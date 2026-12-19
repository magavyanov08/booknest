import { z } from 'zod';
import { GENRES } from '../lib';
import type { Book, BookInput, Genre } from '../types';

const CURRENT_YEAR = new Date().getFullYear();

const integer = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label}: введите число` })
    .int(`${label}: целое число`)
    .min(min, `${label}: не меньше ${min}`)
    .max(max, `${label}: не больше ${max}`);

const genreValues = GENRES.map((item) => item.value) as [Genre, ...Genre[]];

export const bookFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Введите название').max(200, 'Название: не длиннее 200 символов'),
    authorId: z.number({ error: 'Выберите автора' }).int().positive('Выберите автора'),
    isbn: z
      .string()
      .trim()
      .regex(/^\d{13}$/, 'ISBN: ровно 13 цифр без дефисов'),
    year: integer('Год издания', 1450, CURRENT_YEAR),
    genre: z.enum(genreValues, { error: 'Выберите жанр' }),
    pages: integer('Страниц', 1, 5000),
    copiesTotal: integer('Всего экземпляров', 1, 100),
    copiesAvailable: integer('Доступно', 0, 100),
    description: z.string().trim().max(2000, 'Описание: не длиннее 2000 символов'),
  })
  .refine((values) => values.copiesAvailable <= values.copiesTotal, {
    error: 'Доступных экземпляров не может быть больше, чем всего',
    path: ['copiesAvailable'],
  });

export type BookFormValues = z.infer<typeof bookFormSchema>;

export type BookFormField = keyof BookFormValues;

export const FIELD_FROM_SERVER: Record<string, BookFormField> = {
  title: 'title',
  author_id: 'authorId',
  isbn: 'isbn',
  year: 'year',
  genre: 'genre',
  pages: 'pages',
  copies_total: 'copiesTotal',
  copies_available: 'copiesAvailable',
  description: 'description',
};

const FIELD_TO_SERVER: Record<BookFormField, keyof BookInput> = {
  title: 'title',
  authorId: 'author_id',
  isbn: 'isbn',
  year: 'year',
  genre: 'genre',
  pages: 'pages',
  copiesTotal: 'copies_total',
  copiesAvailable: 'copies_available',
  description: 'description',
};

export function toInput(values: BookFormValues): BookInput {
  return {
    title: values.title,
    author_id: values.authorId,
    isbn: values.isbn,
    year: values.year,
    genre: values.genre,
    pages: values.pages,
    copies_total: values.copiesTotal,
    copies_available: values.copiesAvailable,
    description: values.description,
  };
}

export function toPatch(values: BookFormValues, dirty: Partial<Record<BookFormField, unknown>>): Partial<BookInput> {
  const input = toInput(values);
  const patch: Partial<BookInput> = {};
  for (const field of Object.keys(dirty) as BookFormField[]) {
    const key = FIELD_TO_SERVER[field];
    Object.assign(patch, { [key]: input[key] });
  }
  return patch;
}

export function toFormValues(book: Book): BookFormValues {
  return {
    title: book.title,
    authorId: book.author.id,
    isbn: book.isbn,
    year: book.year,
    genre: book.genre,
    pages: book.pages,
    copiesTotal: book.copies_total,
    copiesAvailable: book.copies_available,
    description: book.description,
  };
}
