const DEFAULT_BASE_URL = 'https://openlibrary.org';
const BROKEN_BASE_URL = 'https://openlibrary.org/this-endpoint-does-not-exist';
const CACHE_TTL_MS = 60_000;
const RETRY_DELAY_MS = 1000;

export const BASE_URL = new URLSearchParams(location.search).get('api') === 'broken'
  ? BROKEN_BASE_URL
  : DEFAULT_BASE_URL;

export class ApiError extends Error {
  constructor(message, { status = 0, kind = 'http', url = '' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.url = url;
  }
}

const cache = new Map();

export function buildUrl(path, params = {}) {
  const url = new URL(path.replace(/^\//, ''), `${BASE_URL}/`);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  url.search = query.toString();
  return url.toString();
}

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
}

async function fetchJson(url, signal) {
  let response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Нет соединения с сервером', { kind: 'network', url });
  }

  if (!response.ok) {
    throw new ApiError(`Сервер ответил кодом ${response.status}`, { status: response.status, url });
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError('Сервер вернул некорректный JSON', { status: response.status, kind: 'parse', url });
  }
}

export async function request(path, params = {}, { signal, retries = 1 } = {}) {
  const url = buildUrl(path, params);
  const cached = cache.get(url);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) return cached.data;

  try {
    const data = await fetchJson(url, signal);
    cache.set(url, { time: Date.now(), data });
    return data;
  } catch (error) {
    const isServerError = error instanceof ApiError && error.status >= 500;
    if (isServerError && retries > 0) {
      await wait(RETRY_DELAY_MS, signal);
      return request(path, params, { signal, retries: retries - 1 });
    }
    throw error;
  }
}

export function isAbortError(error) {
  return error?.name === 'AbortError';
}

export function coverUrl(coverId, size = 'M') {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : '';
}
