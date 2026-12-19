import { useFetch } from '../../../shared/hooks/useFetch';
import { getBook } from '../api';

export function useBook(id: number | null) {
  return useFetch(id === null ? null : `book:${id}`, (signal) => getBook(id ?? 0, signal));
}
