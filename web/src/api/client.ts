import type { ApiErrorKind } from '../types';

const DEFAULT_BASE_URL = 'https://openlibrary.org';
const BROKEN_BASE_URL = 'https://openlibrary.org/this-endpoint-does-not-exist';
const CACHE_TTL_MS = 60_000;
const RETRY_DELAY_MS = 800;

export const BASE_URL =
  new URLSearchParams(window.location.search).get('api') === 'broken' ? BROKEN_BASE_URL : DEFAULT_BASE_URL;

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;

  constructor(message: string, status: number, kind: ApiErrorKind) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
  }
}

type Params = Record<string, string | number | undefined>;

const cache = new Map<string, { time: number; data: unknown }>();

export function buildUrl(path: string, params: Params = {}): string {
  const url = new URL(path.replace(/^\//, ''), `${BASE_URL}/`);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  url.search = query.toString();
  return url.toString();
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function fetchJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal: signal ?? null, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError('Нет соединения с сервером', 0, 'network');
  }

  if (!response.ok) {
    throw new ApiError(`Сервер ответил кодом ${response.status}`, response.status, 'http');
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    throw new ApiError('Сервер вернул некорректный JSON', response.status, 'parse');
  }
}

export async function request(
  path: string,
  params: Params = {},
  options: { signal?: AbortSignal; retries?: number } = {},
): Promise<unknown> {
  const { signal, retries = 1 } = options;
  const url = buildUrl(path, params);
  const cached = cache.get(url);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) return cached.data;

  try {
    const data = await fetchJson(url, signal);
    cache.set(url, { time: Date.now(), data });
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status >= 500 && retries > 0) {
      await wait(RETRY_DELAY_MS, signal);
      return request(path, params, { ...(signal ? { signal } : {}), retries: retries - 1 });
    }
    throw error;
  }
}
