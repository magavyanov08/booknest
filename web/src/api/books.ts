import type { BookDetails, ErrorInfo, Filters, SearchResult } from '../types';
import { authorKeys, mapSearchResponse, mapWork, searchParams } from '../lib/books';
import { ApiError, isAbortError, request } from './client';

function optional(promise: Promise<unknown>): Promise<unknown> {
  return promise.catch((error: unknown) => {
    if (isAbortError(error)) throw error;
    return null;
  });
}

export async function searchBooks(filters: Filters, signal?: AbortSignal): Promise<SearchResult> {
  const data = await request('/search.json', searchParams(filters), signal ? { signal } : {});
  return mapSearchResponse(data);
}

export async function getBookDetails(id: string, signal?: AbortSignal): Promise<BookDetails> {
  const options = signal ? { signal } : {};
  const [work, ratings] = await Promise.all([
    request(`/works/${id}.json`, {}, options),
    optional(request(`/works/${id}/ratings.json`, {}, options)),
  ]);

  const results = await Promise.allSettled(authorKeys(work).map((key) => request(`${key}.json`, {}, options)));
  const authors = results.flatMap((result) => {
    if (result.status !== 'fulfilled') return [];
    const value = result.value;
    return typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string'
      ? [value.name]
      : [];
  });

  return mapWork(work, authors, ratings);
}

export function toErrorInfo(error: unknown): ErrorInfo {
  if (error instanceof ApiError) return { status: error.status, kind: error.kind };
  return { status: 0, kind: 'parse' };
}
