import { config } from '../config.js';

export class ApiError extends Error {
  constructor(message, { status = 0, kind = 'http', url = '' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.url = url;
  }
}

function buildUrl(baseUrl, path, params) {
  const url = new URL(path.replace(/^\//, ''), baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  url.search = query.toString();
  return url.toString();
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}

async function attempt(url, { signal, timeoutMs }) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response;
  try {
    response = await fetch(url, { signal: combined, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (timeout.aborted && !signal?.aborted) {
      throw new ApiError(`Сервер не ответил за ${timeoutMs} мс`, { kind: 'timeout', url });
    }
    if (error?.name === 'AbortError') throw error;
    throw new ApiError('Нет соединения с сервером', { kind: 'network', url });
  }
  if (!response.ok) {
    throw new ApiError(`Сервер ответил кодом ${response.status}`, { status: response.status, url });
  }
  try {
    return await response.json();
  } catch {
    throw new ApiError('Ответ сервера — не JSON', { status: response.status, kind: 'parse', url });
  }
}

export async function apiRequest(path, {
  params = {},
  signal,
  baseUrl = config.apiBaseUrl,
  timeoutMs = config.timeoutMs,
  retryDelayMs = config.retryDelayMs,
} = {}) {
  const url = buildUrl(baseUrl, path, params);
  try {
    return await attempt(url, { signal, timeoutMs });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status < 500) throw error;
    await delay(retryDelayMs, signal);
    return attempt(url, { signal, timeoutMs });
  }
}
