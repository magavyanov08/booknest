export type ApiErrorKind = 'http' | 'network' | 'parse';

export interface ErrorInfo {
  status: number;
  kind: ApiErrorKind;
}

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly detail: unknown;

  constructor(message: string, status: number, kind: ApiErrorKind, detail: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.detail = detail;
  }
}

const brokenMode = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('api') === 'broken';

export const API_BASE_URL = brokenMode ? '/api/broken' : '/api/v1';

export const RETRY_DELAY_MS = 1000;

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

function buildHeaders(hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (hasBody) headers['Content-Type'] = 'application/json';
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

type Params = Record<string, string | number | boolean | undefined>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  params?: Params;
  body?: unknown;
  signal?: AbortSignal | undefined;
  retries?: number;
}

export function buildUrl(path: string, params: Params = {}): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== false) query.set(key, String(value));
  }
  const search = query.toString();
  return `${API_BASE_URL}${path}${search ? `?${search}` : ''}`;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export function toErrorInfo(error: unknown): ErrorInfo {
  if (error instanceof ApiError) return { status: error.status, kind: error.kind };
  return { status: 0, kind: 'parse' };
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

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new ApiError('Сервер вернул некорректный JSON', response.status, 'parse');
  }
}

export async function request(path: string, options: RequestOptions = {}): Promise<unknown> {
  const { method = 'GET', params, body, signal, retries = method === 'GET' ? 1 : 0 } = options;
  let response: Response;
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      signal: signal ?? null,
      headers: buildHeaders(body !== undefined),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new ApiError('Нет соединения с сервером', 0, 'network');
  }

  if (!response.ok) {
    if (response.status >= 500 && retries > 0) {
      await wait(RETRY_DELAY_MS, signal);
      return request(path, { ...options, retries: retries - 1 });
    }
    const detail = await readJson(response).catch(() => null);
    throw new ApiError(`Сервер ответил кодом ${response.status}`, response.status, 'http', detail);
  }

  return readJson(response);
}
