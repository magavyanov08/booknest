import { request } from '../../shared/api/client';
import { PAGE_SIZE } from './lib';
import type { AuthorRef, Book, BookInput, BookQuery, Page } from './types';

export function listBooks(query: BookQuery, signal?: AbortSignal): Promise<Page<Book>> {
  return request('/books', {
    signal,
    params: {
      q: query.q.trim(),
      genre: query.genre,
      available_only: query.availableOnly,
      sort: query.sort,
      page: query.page,
      size: PAGE_SIZE,
    },
  }) as Promise<Page<Book>>;
}

export function getBook(id: number, signal?: AbortSignal): Promise<Book> {
  return request(`/books/${id}`, { signal }) as Promise<Book>;
}

export function createBook(input: BookInput): Promise<Book> {
  return request('/books', { method: 'POST', body: input }) as Promise<Book>;
}

export function updateBook(id: number, input: Partial<BookInput>): Promise<Book> {
  return request(`/books/${id}`, { method: 'PATCH', body: input }) as Promise<Book>;
}

export function listAuthors(signal?: AbortSignal): Promise<Page<AuthorRef>> {
  return request('/authors', { signal, params: { size: 100 } }) as Promise<Page<AuthorRef>>;
}

export function listBookOptions(signal?: AbortSignal): Promise<Page<Book>> {
  return request('/books', { signal, params: { size: 50, sort: 'title' } }) as Promise<Page<Book>>;
}
