import { z } from 'zod';
import type { LoanInput } from './types';

export const MAX_LOAN_DAYS = 60;

const DAY_MS = 86_400_000;

const date = (label: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${label}: выберите дату`);

export const loanSchema = z
  .object({
    bookId: z.number({ error: 'Выберите книгу' }).int().positive('Выберите книгу'),
    userId: z.number({ error: 'Выберите читателя' }).int().positive('Выберите читателя'),
    issuedAt: date('Дата выдачи'),
    dueDate: date('Дата возврата'),
  })
  .refine((values) => values.dueDate > values.issuedAt, {
    error: 'Дата возврата должна быть позже даты выдачи',
    path: ['dueDate'],
  });

export const borrowSchema = z.object({ dueDate: date('Дата возврата') });

export type LoanValues = z.infer<typeof loanSchema>;
export type BorrowValues = z.infer<typeof borrowSchema>;

export const LOAN_FIELD_FROM_SERVER: Record<string, keyof LoanValues> = {
  book_id: 'bookId',
  user_id: 'userId',
  issued_at: 'issuedAt',
  due_at: 'dueDate',
};

export function toLoanInput(values: LoanValues): LoanInput {
  return { book_id: values.bookId, user_id: values.userId, issued_at: values.issuedAt, due_at: values.dueDate };
}

export function localDate(offsetDays = 0): string {
  return new Date(Date.now() + offsetDays * DAY_MS).toLocaleDateString('sv-SE');
}
