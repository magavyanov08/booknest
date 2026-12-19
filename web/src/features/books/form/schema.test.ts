import { describe, expect, it } from 'vitest';
import { bookFormSchema, toPatch, type BookFormValues } from './schema';

const valid: BookFormValues = {
  title: 'Пикник на обочине',
  authorId: 9,
  isbn: '9785170000012',
  year: 1972,
  genre: 'sci-fi',
  pages: 256,
  copiesTotal: 2,
  copiesAvailable: 1,
  description: '',
};

const messages = (values: unknown) => {
  const result = bookFormSchema.safeParse(values);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), issue.message]));
};

describe('схема формы книги', () => {
  it('пропускает корректные данные', () => {
    expect(bookFormSchema.safeParse(valid).success).toBe(true);
  });

  it('проверяет поля по отдельности', () => {
    expect(messages({ ...valid, title: '  ', isbn: '978-5', year: 3000, pages: Number.NaN, authorId: Number.NaN })).toMatchObject({
      title: 'Введите название',
      isbn: 'ISBN: ровно 13 цифр без дефисов',
      year: `Год издания: не больше ${new Date().getFullYear()}`,
      pages: 'Страниц: введите число',
      authorId: 'Выберите автора',
    });
  });

  it('межполевое правило привязано к полю «Доступно»', () => {
    expect(messages({ ...valid, copiesTotal: 1, copiesAvailable: 3 })).toEqual({
      copiesAvailable: 'Доступных экземпляров не может быть больше, чем всего',
    });
  });

  it('PATCH содержит только изменённые поля в формате сервера', () => {
    expect(toPatch({ ...valid, pages: 300, copiesTotal: 3 }, { pages: true, copiesTotal: true })).toEqual({ pages: 300, copies_total: 3 });
  });
});
