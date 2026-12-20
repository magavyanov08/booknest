import { useFetch } from '../../shared/hooks/useFetch';
import { getLoan, listLoans, listReaders } from './api';

export function useLoan(id: number | null) {
  return useFetch(id === null ? null : `loan:${id}`, (signal) => getLoan(id ?? 0, signal));
}

export function useLoans(active: boolean | null, page: number, version: number) {
  return useFetch(`loans:${String(active)}:${page}:${version}`, (signal) => listLoans({ active, page }, signal));
}

export function useReaders() {
  const state = useFetch('readers', listReaders);
  return { ...state, data: state.data?.items ?? null };
}
