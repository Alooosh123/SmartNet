import { type KitTextKey, kitText } from '../lib/i18n';
import type { AssistantAnswer } from './AssistantPanel';

/** A document the answer cites; `n` is the number the reply shows for it, like [2]. */
export interface AssistantSource {
  n?: number;
  title?: string | null;
  doc_id?: string;
  /** Linked only when it is an http(s) address or a path on this site. */
  url?: string | null;
}

/** One event of the streaming endpoint (`POST /api/assistant/stream`, server-sent events). */
export type AssistantStreamEvent =
  | { type: 'status'; text: string }
  | { type: 'delta'; text: string }
  | { type: 'done'; status?: string; attachments: unknown[]; sources: AssistantSource[]; thread_id?: number | null }
  | { type: 'error'; message: string; retryable: boolean };

/** The reply while it is being written: its text so far, and what the assistant is doing when it is not writing. */
export interface LiveReply {
  text: string;
  status: string | null;
}

const BLANK_LINE = /\r?\n\r?\n/;

/**
 * Reads server-sent events from a `fetch` response body. `EventSource` can't send a POST body,
 * so the stream is read directly. Comment lines (keep-alives) and unknown events are skipped.
 */
export async function* readAssistantStream(body: ReadableStream<Uint8Array>): AsyncGenerator<AssistantStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      for (let end = buffer.search(BLANK_LINE); end >= 0; end = buffer.search(BLANK_LINE)) {
        const event = parseEvent(buffer.slice(0, end));
        buffer = buffer.slice(end).replace(BLANK_LINE, '');
        if (event) yield event;
      }
      if (done) return; // an event cut off by the end of the stream is dropped, as in EventSource
    }
  } finally {
    // Stops the download when the reader leaves early (the answer is done, or the panel closed).
    await reader.cancel().catch(() => undefined);
  }
}

function parseEvent(block: string): AssistantStreamEvent | null {
  let name = 'message';
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue;
    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (field === 'event') name = value;
    else if (field === 'data') data.push(value);
  }
  if (data.length === 0) return null;
  let payload: unknown;
  try {
    payload = JSON.parse(data.join('\n'));
  } catch {
    return null;
  }
  if (!isRecord(payload)) return null;
  const text = typeof payload.text === 'string' ? payload.text : '';
  switch (name) {
    case 'status':
      return { type: 'status', text };
    case 'delta':
      return { type: 'delta', text };
    case 'done':
      return {
        type: 'done',
        attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
        sources: Array.isArray(payload.sources)
          ? payload.sources.filter(isRecord).map(toSource).filter((s) => s.title || s.doc_id || s.url)
          : [],
        ...(typeof payload.status === 'string' ? { status: payload.status } : {}),
        ...(typeof payload.thread_id === 'number' ? { thread_id: payload.thread_id } : {}),
      };
    case 'error':
      return {
        type: 'error',
        message: typeof payload.message === 'string' ? payload.message : '',
        retryable: payload.retryable !== false,
      };
    default:
      return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toSource(raw: Record<string, unknown>): AssistantSource {
  return {
    ...(typeof raw.n === 'number' ? { n: raw.n } : {}),
    ...(typeof raw.title === 'string' ? { title: raw.title } : {}),
    ...(typeof raw.doc_id === 'string' ? { doc_id: raw.doc_id } : {}),
    ...(typeof raw.url === 'string' ? { url: raw.url } : {}),
  };
}

/**
 * Reads a streamed reply, reporting the text as it arrives, and resolves with the whole answer
 * at `done`. A refused request (429, 503…) or an `error` event throws an `Error` with the
 * server's message, and a lost connection the kit's own, so the panel can offer «إعادة المحاولة».
 */
export async function readStreamedAnswer(
  request: Response | Promise<Response>,
  onProgress: (live: LiveReply) => void,
): Promise<AssistantAnswer> {
  let response: Response;
  try {
    response = await request;
  } catch (e) {
    throw readable(e, 'assistantError');
  }
  if (!response.ok) throw new Error(await errorMessage(response));
  if (!response.body) throw new Error(kitText('assistantError'));
  try {
    return await readEvents(response.body, onProgress);
  } catch (e) {
    throw readable(e, 'assistantInterrupted');
  }
}

/** The browser reports a lost connection as a `TypeError` ("Failed to fetch"); show the kit's words instead. */
function readable(error: unknown, fallback: KitTextKey): unknown {
  return error instanceof TypeError ? new Error(kitText(fallback)) : error;
}

async function readEvents(body: ReadableStream<Uint8Array>, onProgress: (live: LiveReply) => void): Promise<AssistantAnswer> {
  let text = '';
  let status: string | null = null;
  let newParagraph = false;
  for await (const event of readAssistantStream(body)) {
    if (event.type === 'done') {
      return {
        reply: text.trim(),
        attachments: event.attachments,
        sources: event.sources,
        ...(event.status ? { status: event.status } : {}),
        ...(event.thread_id !== undefined ? { thread_id: event.thread_id } : {}),
      };
    }
    if (event.type === 'error') throw new Error(event.message || kitText('assistantError'));
    if (event.type === 'status') {
      status = event.text || null;
      newParagraph = text.trim() !== ''; // text written after a tool runs starts a new paragraph
    } else {
      if (!event.text) continue;
      if (newParagraph) text = `${text.trimEnd()}\n\n`;
      newParagraph = false;
      text += event.text;
      status = null;
    }
    onProgress({ text, status });
  }
  throw new Error(kitText('assistantInterrupted')); // the connection ended before `done`
}

async function errorMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { message?: unknown; detail?: unknown } | null;
  const message = body?.message ?? body?.detail; // FastAPI puts it in `detail`
  return typeof message === 'string' && message ? message : kitText('assistantError');
}
