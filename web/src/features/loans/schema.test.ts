import { describe, expect, it } from 'vitest';
import { loanSchema } from './schema';

const valid = {
  bookId: 10,
  readerName: 'Мадияр',
  readerEmail: 'reader@example.com',
  ticketNumber: 15,
  issuedAt: '2026-12-01',
  dueDate: '2026-12-15',
};

describe('схема выдачи', () => {
  it('принимает корректную выдачу', () => {
    expect(loanSchema.safeParse(valid).success).toBe(true);
  });

  it('дата возврата строго позже даты выдачи, ошибка на поле dueDate', () => {
    const result = loanSchema.safeParse({ ...valid, dueDate: '2026-12-01' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual(['dueDate']);
  });

  it('проверяет e-mail и положительный номер билета', () => {
    const result = loanSchema.safeParse({ ...valid, readerEmail: 'reader@', ticketNumber: -3 });
    expect(result.error?.issues.map((issue) => issue.path.join('.')).sort()).toEqual(['readerEmail', 'ticketNumber']);
  });
});
