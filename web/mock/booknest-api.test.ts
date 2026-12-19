import { describe, expect, it } from 'vitest';
import { createStore, handle, isbnChecksumOk } from './booknest-api.ts';

const valid = {
  title: 'Пикник на обочине',
  isbn: '9785170000012',
  year: 1972,
  genre: 'sci-fi',
  author_id: 1,
  pages: 256,
  copies_total: 2,
  copies_available: 1,
  description: '',
};

describe('заглушка BookNest API', () => {
  it('проверяет контрольную цифру ISBN-13', () => {
    expect(isbnChecksumOk('9785170000012')).toBe(true);
    expect(isbnChecksumOk('9785170000013')).toBe(false);
  });

  it('отдаёт конверт с пагинацией и фильтрами', () => {
    const store = createStore();
    const result = handle(store, 'GET', '/api/v1/books?genre=classic&size=5&page=2', undefined);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ total: 9, page: 2, size: 5 });
  });

  it('создаёт книгу, ловит дубликат ISBN и нарушения ограничений', () => {
    const store = createStore();
    expect(handle(store, 'POST', '/api/v1/books', valid).status).toBe(201);
    expect(handle(store, 'POST', '/api/v1/books', valid).status).toBe(409);
    const invalid = handle(store, 'POST', '/api/v1/books', { ...valid, isbn: '9785170000013', copies_available: 5 });
    expect(invalid.status).toBe(422);
    expect(JSON.stringify(invalid.body)).toContain('copies_available');
  });

  it('обновляет частично, удаляет и возвращает 404', () => {
    const store = createStore();
    expect(handle(store, 'PATCH', '/api/v1/books/1', { pages: 500 }).body).toMatchObject({ id: 1, pages: 500 });
    expect(handle(store, 'DELETE', '/api/v1/books/1', undefined).status).toBe(204);
    expect(handle(store, 'GET', '/api/v1/books/1', undefined).status).toBe(404);
  });

  it('имитирует сбой сервера', () => {
    expect(handle(createStore(), 'GET', '/api/broken/books', undefined).status).toBe(500);
  });
});
