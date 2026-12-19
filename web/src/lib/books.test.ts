import { describe, expect, it } from 'vitest';
import fixture from '../../../tests/fixtures/search-tolkien.json';
import {
  authorKeys,
  describeError,
  filtersToHash,
  hashToFilters,
  INITIAL_FILTERS,
  isQueryTooShort,
  isValidWorkId,
  mapSearchResponse,
  mapWork,
  sanitizeFilters,
  searchParams,
  totalPages,
} from './books';
import { removeBook, sanitizeWishlist, toggleBook } from './wishlist';
import { pluralBooks } from './format';

describe('ответы Open Library', () => {
  it('преобразует реальный ответ поиска', () => {
    const { total, books } = mapSearchResponse(fixture);
    expect(total).toBe(2146);
    expect(books).toHaveLength(20);
    expect(books[0]).toEqual({
      id: 'OL27482W',
      title: 'The Hobbit',
      author: 'J.R.R. Tolkien',
      year: 1937,
      coverId: 14627509,
      rating: 4.3,
      editions: 483,
    });
  });

  it('не падает на пустых и неполных данных', () => {
    expect(mapSearchResponse(null)).toEqual({ total: 0, books: [] });
    expect(mapSearchResponse({ docs: [{ key: '/works/OL1W' }] }).books[0]?.author).toBe('Автор неизвестен');
  });

  it('собирает детали книги', () => {
    const work = {
      key: '/works/OL893414W',
      title: 'Dune',
      description: { value: ' Arrakis ' },
      covers: [-1, 11481354],
      authors: [{ author: { key: '/authors/OL79034A' } }, { author: { key: 'bad' } }],
    };
    expect(authorKeys(work)).toEqual(['/authors/OL79034A']);
    const book = mapWork(work, ['Frank Herbert'], { summary: { average: 4.32, count: 475 } });
    expect(book).toMatchObject({ description: 'Arrakis', coverId: 11481354, rating: 4.3, ratingCount: 475 });
    expect(mapWork(work, [], null).ratingsFailed).toBe(true);
  });
});

describe('фильтры и запросы', () => {
  it('строит параметры запроса', () => {
    expect(searchParams({ query: ' dune ', genre: 'Fantasy', sort: 'rating', page: 3 })).toMatchObject({
      q: 'dune',
      subject: 'Fantasy',
      sort: 'rating',
      page: 3,
      limit: 20,
    });
  });

  it('считает страницы и проверяет длину запроса', () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(2146)).toBe(108);
    expect(isQueryTooShort('ab')).toBe(true);
    expect(isQueryTooShort(' abc ')).toBe(false);
  });

  it('очищает испорченные данные и синхронизирует hash', () => {
    expect(sanitizeFilters('oops')).toEqual(INITIAL_FILTERS);
    const filters = { query: 'dune', genre: 'Fantasy', sort: 'new', page: 2 } as const;
    expect(hashToFilters(filtersToHash(filters))).toEqual(filters);
    expect(hashToFilters('#my-list')).toBeNull();
    expect(isValidWorkId('../etc')).toBe(false);
  });

  it('различает сеть, 4xx и 5xx', () => {
    expect(describeError({ status: 0, kind: 'network' }).title).toMatch(/подключения/);
    expect(describeError({ status: 422, kind: 'http' }).title).toMatch(/422/);
    expect(describeError({ status: 503, kind: 'http' }).title).toMatch(/503/);
  });
});

describe('список желаемого', () => {
  it('обновляется иммутабельно', () => {
    const list = Object.freeze([]);
    const book = { id: 'OL1W', title: 'A', author: 'B' };
    const added = toggleBook(list, book);
    expect(added).toHaveLength(1);
    expect(list).toHaveLength(0);
    expect(toggleBook(added, book)).toEqual([]);
    expect(removeBook(added, 'OL1W')).toEqual([]);
    expect(sanitizeWishlist([book, book, { id: 'x' }, null])).toHaveLength(1);
  });

  it('склоняет слово «книга»', () => {
    expect(pluralBooks(1)).toBe('1 книга');
    expect(pluralBooks(3)).toBe('3 книги');
    expect(pluralBooks(2146)).toBe('2 146 книг'.replace(' ', '\u00a0'));
  });
});
