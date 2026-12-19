import { useFetch } from '../../../shared/hooks/useFetch';
import { listBooks } from '../api';
import type { BookQuery } from '../types';

export function useBooks(query: BookQuery) {
  const key = `books:${JSON.stringify(query)}`;
  return useFetch(key, (signal) => listBooks(query, signal));
}
