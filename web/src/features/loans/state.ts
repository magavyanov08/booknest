import type { Loan } from './types';

export const formatDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('ru-RU');

export function loanState(loan: Loan, today: string): { label: string; tone: 'ok' | 'busy' | 'muted' } {
  if (loan.returned_at) return { label: `возвращена ${formatDate(loan.returned_at)}`, tone: 'muted' };
  if (loan.due_at < today) return { label: `просрочена с ${formatDate(loan.due_at)}`, tone: 'busy' };
  return { label: `до ${formatDate(loan.due_at)}`, tone: 'ok' };
}
