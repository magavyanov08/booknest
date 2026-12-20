import { describe, expect, it } from 'vitest';
import { loanSchema, toLoanInput } from './schema';

const valid = { bookId: 10, userId: 3, issuedAt: '2026-12-01', dueDate: '2026-12-15' };

describe('схема выдачи', () => {
  it('принимает корректную выдачу и переводит её в формат API', () => {
    expect(loanSchema.safeParse(valid).success).toBe(true);
    expect(toLoanInput(valid)).toEqual({ book_id: 10, user_id: 3, issued_at: '2026-12-01', due_at: '2026-12-15' });
  });

  it('дата возврата строго позже даты выдачи, ошибка на поле dueDate', () => {
    const result = loanSchema.safeParse({ ...valid, dueDate: '2026-12-01' });
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual(['dueDate']);
  });

  it('требует выбрать книгу и читателя', () => {
    const result = loanSchema.safeParse({ ...valid, bookId: Number.NaN, userId: Number.NaN });
    expect(result.error?.issues.map((issue) => issue.message).sort()).toEqual(['Выберите книгу', 'Выберите читателя']);
  });
});
