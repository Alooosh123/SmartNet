import { keychain } from './mocks';
import { api, ApiError, configureApi, hasSession, saveSession, setupLanguage } from '@/asaas-mobile';

type Call = { url: string; headers: Headers; body?: unknown };
let calls: Call[];
let signedOut: jest.Mock;

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** A fake server: `handler` answers each request; every request is recorded. */
function serve(handler: (call: Call) => Response | Promise<Response>) {
  global.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const call = { url: String(url), headers: new Headers(init?.headers), body: init?.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(call);
    if (init?.signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    return handler(call);
  }) as typeof fetch;
}

beforeEach(async () => {
  keychain.clear();
  calls = [];
  signedOut = jest.fn();
  setupLanguage({ languages: ['ar', 'en'] });
  configureApi({ baseUrl: 'https://api.test/', onSignedOut: signedOut });
  await saveSession(null, null);
});

test('sends the bearer token and the language', async () => {
  await saveSession('access-1', 'refresh-1');
  serve(() => json(200, { ok: true }));
  await expect(api.get('/me')).resolves.toEqual({ ok: true });
  expect(calls[0]?.url).toBe('https://api.test/me');
  expect(calls[0]?.headers.get('Authorization')).toBe('Bearer access-1');
  expect(calls[0]?.headers.get('X-Lang')).toBe('ar');
  expect(keychain.get('asaas.refresh')).toBe('refresh-1');
});

test('an expired token is refreshed once for concurrent requests, then they retry', async () => {
  await saveSession('old', 'refresh-1');
  serve(({ url, headers }) => {
    if (url.endsWith('/auth/refresh')) return json(200, { access_token: 'new', refresh_token: 'refresh-2' });
    return headers.get('Authorization') === 'Bearer new' ? json(200, { url }) : json(401, { message: 'expired' });
  });
  const [a, b] = await Promise.all([api.get<{ url: string }>('/a'), api.get<{ url: string }>('/b')]);
  expect([a.url, b.url]).toEqual(['https://api.test/a', 'https://api.test/b']);
  expect(calls.filter((c) => c.url.endsWith('/auth/refresh'))).toHaveLength(1);
  expect(calls.find((c) => c.url.endsWith('/auth/refresh'))?.body).toEqual({ refresh_token: 'refresh-1' });
  expect(keychain.get('asaas.refresh')).toBe('refresh-2');
  expect(signedOut).not.toHaveBeenCalled();
});

test('a refused refresh token ends the session', async () => {
  await saveSession('old', 'refresh-1');
  serve(({ url }) => (url.endsWith('/auth/refresh') ? json(401, { message: 'no' }) : json(401, { message: 'expired' })));
  await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
  expect(keychain.has('asaas.refresh')).toBe(false);
  expect(hasSession()).toBe(false);
  expect(signedOut).toHaveBeenCalledTimes(1);
});

test('a refresh lost to a weak network does not sign the person out', async () => {
  await saveSession('old', 'refresh-1');
  serve(({ url }) => {
    if (url.endsWith('/auth/refresh')) throw new TypeError('Network request failed');
    return json(401, { message: 'expired' });
  });
  await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
  expect(keychain.get('asaas.refresh')).toBe('refresh-1');
  expect(signedOut).not.toHaveBeenCalled();
});

test("the server's message reaches the person; a missing one falls back to the kit's", async () => {
  serve(({ url }) => (url.endsWith('/x') ? json(422, { message: 'المبلغ أكبر من الرصيد' }) : json(500, null)));
  await expect(api.post('/x', { amount: 5 })).rejects.toEqual(new ApiError('المبلغ أكبر من الرصيد', 422));
  await expect(api.get('/y')).rejects.toEqual(new ApiError('حدث خطأ غير متوقع', 500));
  expect(calls[0]?.headers.get('Content-Type')).toBe('application/json');
});

test('no connection and timeouts become status 0 with the offline sentence', async () => {
  serve(() => {
    throw new TypeError('Network request failed');
  });
  await expect(api.get('/me')).rejects.toMatchObject({ status: 0, message: expect.stringContaining('تعذّر الاتصال') });

  jest.useFakeTimers();
  global.fetch = jest.fn(
    (_url: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))),
  ) as typeof fetch;
  const pending = api.get('/slow');
  jest.advanceTimersByTime(15_000);
  await expect(pending).rejects.toMatchObject({ status: 0 });
  jest.useRealTimers();
});

test('a request cancelled by its screen is not reported as an error', async () => {
  serve(() => json(200, {}));
  const controller = new AbortController();
  controller.abort();
  await expect(api.get('/me', controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
});

test('204 answers null', async () => {
  serve(() => new Response(null, { status: 204 }));
  await expect(api.del('/item/1')).resolves.toBeNull();
});
