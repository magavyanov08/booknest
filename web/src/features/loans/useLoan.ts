import { useFetch } from '../../shared/hooks/useFetch';
import { getLoan } from './api';

export function useLoan(id: number | null) {
  return useFetch(id === null ? null : `loan:${id}`, (signal) => getLoan(id ?? 0, signal));
}
