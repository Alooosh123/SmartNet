# The Asaas robot assistant

The floating robot at the bottom of the page opens a small glass chat window, which takes the
full screen on phones. The full waving robot is the launcher and welcomes the user. Inside the
chat only its face shows, in four moods: `smile` in the header, `happy` on replies,
`waiting` while typing, and `celebrate` when a reply carries attachments. The greeting uses
the first name: «مساء الخير يا أيوب».

The kit has the **interface only**. The site provides an `ask` function that calls its own
server, and optionally `askStream` to show the reply as it is written.

## Mount it

```tsx
import { AssistantWidget, type AssistantMessage } from './asaas-ui';

<AssistantWidget
  user={{ id: me.id, displayName: me.displayName }}
  ask={(messages: AssistantMessage[]) => api.post('/assistant', { messages })} // → { reply, attachments? }
  askStream={(messages, threadId, signal) => fetch('/api/assistant/stream', { // optional: streamed replies
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, thread_id: threadId }),
    credentials: 'include',
    signal,
  })}
  title="مساعد أساس"
  subtitle="اسأل عن بياناتك"
  suggestions={['كم الرصيد الآن؟', 'من لم يدفع هذا الشهر؟']}
  intro="اسأل عن أي شيء في الموقع وسأجيبك من بياناته."
  disclaimer="يجيب من بيانات الموقع فقط وقد يخطئ."
  renderAttachment={(a) => <MyConfirmCard proposal={a} />} // optional
  images // optional: a «أرفق صورة» button; also paste a photo
  history={history} // optional: «محادثاتي السابقة»
  welcome={(send) => <Alerts onAsk={send} />} // optional: extra content in the empty chat
/>
```

`ask` receives `(messages, threadId)` and returns `{ reply, attachments?, thread_id? }`.
Replies are shown as safe Markdown (`<Markdown text>`, also exported): headings, bullet and
numbered lists, bold, italic, `code` and https links, built as React nodes, never HTML.

- **Photos (`images`).** The person can attach or paste one photo per question (a receipt, a
  screenshot). `prepareImage` shrinks it to a JPEG data URL before sending; it goes on the
  latest message only (`AssistantMessage.image`) and is not kept in the saved chat, which
  remembers only that there was one.
- **Streaming (`askStream`).** Pass a function that calls the server's streaming endpoint and
  returns the `fetch` response; the panel then uses it instead of `ask`. The reply appears as
  it is written, with the server's status text (for example «يبحث في بياناتك…») while it runs
  tools or searches, and text after a status starts a new paragraph. At `done` the panel shows the
  attachments, the cited sources (`[n]` and title, linked only when `url` is an http(s)
  address or a path on the site) and, for `status: "unverified"`, a warning to check the
  answer. A refused request (429, 503) or an `error` event shows inline with «إعادة المحاولة»,
  using the server's `detail` or `message`; a reply cut off before `done` is dropped, and only
  finished replies are kept in the chat. Closing the chat aborts the request, which stops the
  server spending tokens. The site's own API client usually can't return a raw `Response`, so
  call `fetch` here, with its credentials and headers, and handle 401 (sign-in) yourself.
  `readAssistantStream` and `readStreamedAnswer` are exported for a site's own chat screen.
- **Saved chats (`history`).** Pass `{ list, open, remove }` that call the server
  (`AssistantHistory`): `list()` → `SavedChat[]` (`id, title, updated_at`), `open(id)` →
  `SavedMessage[]`, `remove(id)`. The header gets «محادثاتي السابقة»; opening one continues
  it, and `ask` then gets its `threadId`. Return `thread_id` from the server on the first
  answer so the next questions join the same conversation.

- Mount it once, inside the signed-in layout, so `user` is known. The chat is kept in
  `sessionStorage` per user id. Clear `sessionStorage` on sign-out so the next person on the
  same browser doesn't see it.
- Only the **last 8 messages** are sent. Long threads made smaller models drift into earlier
  answers.
- Errors thrown by `ask` show inline with «إعادة المحاولة» (retry). Throw an `Error` with a
  readable message in the page language. The widget's own texts follow `<html lang>` (see `kitText`).
- Show the widget only when the server has the assistant switched on (for example, a
  `GET /assistant/status`). Otherwise the robot leads nowhere.

## Server side

The endpoint, tools, permissions, limits and the lessons from the Asaas fund are in the `ai` skill: [assistant-pattern.md](../../../ai/references/assistant-pattern.md) (installed as `ai/references/assistant-pattern.md`). The widget expects `POST /api/assistant { messages, thread_id? }` → `{ reply, attachments, thread_id? }`, 429 when over the limit and 503 when the model is unavailable. With `askStream`, `POST /api/assistant/stream` takes the same body and answers `text/event-stream` with `status` `{ text }`, `delta` `{ text }`, `done` `{ status, attachments, sources, thread_id? }` and `error` `{ message, retryable }` events (`ai/references/llm-integration.md`, Streaming); `thread_id` in `done` joins the next questions to the saved conversation. With `images`, the server must accept a JPEG data URL in the last message's `image` and pass it to a model that reads images.
