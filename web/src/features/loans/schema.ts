import { z } from 'zod';
import type { LoanInput } from './types';

const date = (label: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${label}: выберите дату`);

export const loanSchema = z
  .object({
    bookId: z.number({ error: 'Выберите книгу' }).int().positive('Выберите книгу'),
    readerName: z.string().trim().min(2, 'Имя: не короче 2 символов').max(80, 'Имя: не длиннее 80 символов'),
    readerEmail: z.email('Введите e-mail в формате name@example.com'),
    ticketNumber: z
      .number({ error: 'Номер билета: введите число' })
      .int('Номер билета: целое число')
      .positive('Номер билета: положительное число'),
    issuedAt: date('Дата выдачи'),
    dueDate: date('Дата возврата'),
  })
  .refine((values) => values.dueDate > values.issuedAt, {
    error: 'Дата возврата должна быть позже даты выдачи',
    path: ['dueDate'],
  });

export type LoanValues = z.infer<typeof loanSchema>;

export const LOAN_FIELD_FROM_SERVER: Record<string, keyof LoanValues> = {
  book_id: 'bookId',
  reader_name: 'readerName',
  reader_email: 'readerEmail',
  ticket_number: 'ticketNumber',
  issued_at: 'issuedAt',
  due_date: 'dueDate',
};

export function toLoanInput(values: LoanValues): LoanInput {
  return {
    book_id: values.bookId,
    reader_name: values.readerName,
    reader_email: values.readerEmail,
    ticket_number: values.ticketNumber,
    issued_at: values.issuedAt,
    due_date: values.dueDate,
  };
}
