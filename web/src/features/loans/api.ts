import { request } from '../../shared/api/client';
import type { Loan, LoanInput } from './types';

export function createLoan(input: LoanInput): Promise<Loan> {
  return request('/loans', { method: 'POST', body: input }) as Promise<Loan>;
}

export function getLoan(id: number, signal?: AbortSignal): Promise<Loan> {
  return request(`/loans/${id}`, { signal }) as Promise<Loan>;
}
