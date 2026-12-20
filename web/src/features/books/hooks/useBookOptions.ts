import { useFetch } from '../../../shared/hooks/useFetch';
import { listBookOptions } from '../api';

export function useBookOptions() {
  const state = useFetch('book-options', listBookOptions);
  return { ...state, data: state.data?.items ?? null };
}
