import { isAbortError, request } from './client.js';
import { authorKeys, mapSearchResponse, mapWork, searchParams } from '../lib/books.js';

function optional(promise) {
  return promise.catch((error) => {
    if (isAbortError(error)) throw error;
    return null;
  });
}

export async function searchBooks(filters, { signal } = {}) {
  const data = await request('/search.json', searchParams(filters), { signal });
  return mapSearchResponse(data);
}

export async function getBookDetails(id, { signal } = {}) {
  const [work, ratings] = await Promise.all([
    request(`/works/${id}.json`, {}, { signal }),
    optional(request(`/works/${id}/ratings.json`, {}, { signal })),
  ]);

  const authorResults = await Promise.allSettled(
    authorKeys(work).map((key) => request(`${key}.json`, {}, { signal })),
  );
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const authors = authorResults
    .filter((result) => result.status === 'fulfilled' && typeof result.value?.name === 'string')
    .map((result) => result.value.name);
  const missingAuthors = authorResults.length - authors.length;

  return { ...mapWork(work, { authors, ratings }), missingAuthors, ratingsFailed: ratings === null };
}
