import { useFetch } from '../../../shared/hooks/useFetch';
import { listAuthors } from '../api';

export function useAuthors() {
  const state = useFetch('authors', listAuthors);
  return { ...state, data: state.data?.items ?? null };
}
