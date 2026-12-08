import { useCallback, useEffect, useRef, useState } from 'react';
import { kitText } from './i18n';
import { getLanguage } from './language';
import { storage } from './storage';

/**
 * The one HTTP client. Screens and hooks never call `fetch` themselves.
 *
 * Sign-in: the access token lives in memory only; the refresh token lives in secure storage. On a 401
 * the client swaps the refresh token for a new pair once (concurrent requests share that one attempt)
 * and retries. The session ends only when the server refuses the refresh token, never because a
 * refresh failed on a weak network. Errors arrive as `ApiError` with the server's `message`
 * (the backend skill's error shape) or a kit sentence; status 0 means no connection.
 */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const REFRESH_KEY = 'asaas.refresh';
const TIMEOUT_MS = 15_000;

let baseUrl = '';
let refreshPath = '/auth/refresh';
let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSignedOut: () => void = () => undefined;

/**
 * Call once at start-up, from the root layout. Read the base URL from `process.env.EXPO_PUBLIC_API_BASE`
 * in one config file: EXPO_PUBLIC_ values are built into the app, so nothing secret goes there.
 */
export function configureApi(options: { baseUrl: string; refreshPath?: string; onSignedOut?: () => void }) {
  baseUrl = options.baseUrl.replace(/\/$/, '');
  if (options.refreshPath) refreshPath = options.refreshPath;
  if (options.onSignedOut) onSignedOut = options.onSignedOut;
}

/** `refresh`: a new token to keep, null to forget it, undefined to leave the stored one as it is. */
export async function saveSession(access: string | null, refresh?: string | null) {
  accessToken = access;
  if (refresh) await storage.set(REFRESH_KEY, refresh);
  else if (refresh === null) await storage.remove(REFRESH_KEY);
}

export const signOutLocally = () => saveSession(null, null);
export const storedRefreshToken = () => storage.get(REFRESH_KEY);
/** True while an access token is in memory. A cold start has none: call `refreshSession()` first. */
export const hasSession = () => accessToken !== null;

const isAuthPath = (path: string) => path.startsWith('/auth/');

async function send(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers);
  if (typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');
  headers.set('X-Lang', getLanguage());
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  // Our own timeout, joined with the caller's signal (a screen that closed).
  const controller = new AbortController();
  const outer = init.signal;
  const forward = () => controller.abort();
  if (outer?.aborted) controller.abort();
  outer?.addEventListener('abort', forward);
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${baseUrl}${path}`, { ...init, headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', forward);
  }
}

async function attemptRefresh(): Promise<boolean> {
  try {
    const token = await storedRefreshToken();
    if (!token) return false;
    const response = await send(refreshPath, { method: 'POST', body: JSON.stringify({ refresh_token: token }) });
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      await saveSession(null, null);
      return false;
    }
    if (!response.ok) return false;
    const body = (await response.json()) as { access_token: string; refresh_token?: string | null };
    await saveSession(body.access_token, body.refresh_token ?? undefined);
    return true;
  } catch {
    return false;
  }
}

/**
 * Swaps the stored refresh token for a new pair. Requests that fail while an attempt is running share
 * it; once it settles, the next 401 starts a fresh attempt instead of reusing an old answer.
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= attemptRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function read(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const type = response.headers.get('content-type') ?? '';
  return type.includes('application/json') ? response.json().catch(() => null) : null;
}

function messageOf(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const { message, detail } = body as { message?: unknown; detail?: unknown };
  if (typeof message === 'string' && message) return message;
  return typeof detail === 'string' && detail ? detail : null;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await send(path, init);
    if (response.status === 401 && !isAuthPath(path) && (await refreshSession())) response = await send(path, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(kitText('offline'), 0);
  }
  const body = await read(response);
  if (response.status === 401 && !isAuthPath(path)) {
    accessToken = null;
    // Only a refused refresh token (now removed) ends the session.
    if (!(await storedRefreshToken().catch(() => null))) onSignedOut();
  }
  if (!response.ok) throw new ApiError(messageOf(body) ?? kitText('unexpectedError'), response.status);
  return body as T;
}

const json = (body: unknown) => (body === undefined ? undefined : JSON.stringify(body));

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>(path, { method: 'POST', body: json(body), headers }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: json(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: json(body) }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  /** Uploads: FormData sets its own Content-Type with the boundary. */
  form: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form }),
};

/**
 * Loads `path` for a screen: `{ data, error, loading, reload, setData }`. `null` waits (an id not known yet).
 * A reload keeps the last data on screen, an answer for a path the screen has left is dropped, and the
 * request is cancelled when the screen closes.
 */
export function useApi<T>(path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const key = path ? `${path}#${attempt}` : null;
  const [state, setState] = useState<{ key: string | null; path: string | null; data?: T; error?: unknown }>({ key: null, path: null });

  useEffect(() => {
    if (!path || !key) return;
    const controller = new AbortController();
    api
      .get<T>(path, controller.signal)
      .then((data) => setState({ key, path, data }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState((s) => ({ key, path, data: s.path === path ? s.data : undefined, error }));
      });
    return () => controller.abort();
  }, [path, key]);

  const current = useRef(path);
  useEffect(() => {
    current.current = path;
  });
  /** Puts an action's answer on screen, unless the screen has moved to another record meanwhile. */
  const setData = useCallback(
    (data: T) => {
      if (path === current.current) setState({ key, path, data });
    },
    [key, path],
  );
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return {
    data: path && state.path === path ? state.data : undefined,
    error: state.key === key ? state.error : undefined,
    loading: Boolean(key) && state.key !== key,
    setData,
    reload,
  };
}
