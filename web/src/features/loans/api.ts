import { request } from '../../shared/api/client';
import type { Page } from '../books/types';
import type { Loan, LoanInput, Reader } from './types';

export function createLoan(input: LoanInput): Promise<Loan> {
  return request('/loans', { method: 'POST', body: input }) as Promise<Loan>;
}

export function getLoan(id: number, signal?: AbortSignal): Promise<Loan> {
  return request(`/loans/${id}`, { signal }) as Promise<Loan>;
}

export function listLoans(query: { active: boolean | null; page: number }, signal?: AbortSignal): Promise<Page<Loan>> {
  return request('/loans', {
    signal,
    params: { page: query.page, size: 20, ...(query.active === null ? {} : { active: query.active }) },
  }) as Promise<Page<Loan>>;
}

export function returnLoan(id: number): Promise<Loan> {
  return request(`/loans/${id}`, { method: 'PATCH', body: {} }) as Promise<Loan>;
}

export function listReaders(signal?: AbortSignal): Promise<Page<Reader>> {
  return request('/users', { signal, params: { role: 'member', size: 50 } }) as Promise<Page<Reader>>;
}
