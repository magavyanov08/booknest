import { describe, expect, it } from 'vitest';
import { ApiError } from './client';
import { errorText, fieldIssues } from './errors';

describe('разбор ошибок сервера', () => {
  it('раскладывает 422 по полям', () => {
    const error = new ApiError('422', 422, 'http', {
      detail: [
        { loc: ['body', 'isbn'], msg: 'Неверная контрольная цифра ISBN', type: 'value_error' },
        { loc: ['body', 'year'], msg: 'Год издания: от 1450 до 2026', type: 'value_error' },
      ],
    });
    expect(fieldIssues(error)).toEqual([
      { field: 'isbn', message: 'Неверная контрольная цифра ISBN' },
      { field: 'year', message: 'Год издания: от 1450 до 2026' },
    ]);
  });

  it('возвращает текст для 409 и пустой список для других кодов', () => {
    const conflict = new ApiError('409', 409, 'http', { detail: 'Книга с таким ISBN уже существует' });
    expect(errorText(conflict)).toBe('Книга с таким ISBN уже существует');
    expect(fieldIssues(conflict)).toEqual([]);
    expect(fieldIssues(new Error('x'))).toEqual([]);
  });
});
