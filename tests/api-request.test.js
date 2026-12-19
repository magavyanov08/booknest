import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, apiRequest } from '../js/api/request.js';

const realFetch = globalThis.fetch;

function mockFetch(responses) {
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push(url);
    const next = responses[Math.min(calls.length - 1, responses.length - 1)];
    return next(options);
  };
  return calls;
}

const json = (status, body) => () => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test('успех: собирает URL из базового адреса и параметров и возвращает JSON', async () => {
  const calls = mockFetch([json(200, { numFound: 1, docs: [{ title: 'Dune' }] })]);
  const data = await apiRequest('/search.json', { params: { q: 'dune', page: 2, empty: '' }, baseUrl: 'https://example.test' });
  assert.equal(data.docs[0].title, 'Dune');
  assert.equal(calls.length, 1);
  assert.equal(calls[0], 'https://example.test/search.json?q=dune&page=2');
});

test('404: fetch не бросает исключение, поэтому клиент сам выбрасывает ApiError без повтора', async () => {
  const calls = mockFetch([json(404, { error: 'notfound' })]);
  await assert.rejects(apiRequest('/works/OL0W.json'), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 404);
    assert.equal(error.kind, 'http');
    return true;
  });
  assert.equal(calls.length, 1);
});

test('500: ровно один повтор с задержкой, затем успех', async () => {
  const calls = mockFetch([json(500, {}), json(200, { ok: true })]);
  const started = Date.now();
  const data = await apiRequest('/search.json', { retryDelayMs: 50 });
  assert.deepEqual(data, { ok: true });
  assert.equal(calls.length, 2);
  assert.ok(Date.now() - started >= 45);
});

test('500 дважды: повтор только один, затем ApiError со статусом 500', async () => {
  const calls = mockFetch([json(500, {}), json(503, {})]);
  await assert.rejects(apiRequest('/search.json', { retryDelayMs: 10 }), (error) => error.status === 503);
  assert.equal(calls.length, 2);
});

test('таймаут: AbortSignal.timeout прерывает зависший запрос', async () => {
  const keepAlive = setTimeout(() => {}, 1000);
  mockFetch([(options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(options.signal.reason));
  })]);
  await assert.rejects(apiRequest('/slow.json', { timeoutMs: 30 }), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.kind, 'timeout');
    return true;
  });
  clearTimeout(keepAlive);
});

test('нет сети: ApiError с kind network', async () => {
  mockFetch([() => Promise.reject(new TypeError('Failed to fetch'))]);
  await assert.rejects(apiRequest('/search.json'), (error) => error.kind === 'network' && error.status === 0);
});
