import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  authorKeys,
  DEFAULT_FILTERS,
  describeError,
  filtersToHash,
  hashToFilters,
  isQueryTooShort,
  isValidWorkId,
  mapSearchResponse,
  mapWork,
  sanitizeFilters,
  searchParams,
  totalPages,
  workIdFromKey,
} from '../js/lib/books.js';
import { removeBook, sanitizeWishlist, toggleBook } from '../js/lib/wishlist.js';
import { debounce } from '../js/lib/debounce.js';

const fixture = JSON.parse(await readFile(new URL('./fixtures/search-tolkien.json', import.meta.url), 'utf8'));

test('ответ поиска Open Library преобразуется в карточки', () => {
  const { total, books } = mapSearchResponse(fixture);
  assert.equal(total, 2146);
  assert.equal(books.length, 20);
  assert.deepEqual(books[0], {
    id: 'OL27482W',
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    year: 1937,
    coverId: 14627509,
    rating: 4.3,
    editions: 483,
  });
});

test('неполные и пустые ответы не ломают преобразование', () => {
  assert.deepEqual(mapSearchResponse({}), { total: 0, books: [] });
  assert.deepEqual(mapSearchResponse(null), { total: 0, books: [] });
  const { books } = mapSearchResponse({ numFound: 1, docs: [{ key: '/works/OL1W' }] });
  assert.equal(books[0].author, 'Автор неизвестен');
  assert.equal(books[0].coverId, null);
  assert.equal(books[0].rating, null);
});

test('детали книги: описание строкой или объектом, авторы, рейтинг', () => {
  const work = {
    key: '/works/OL893414W',
    title: 'Dune',
    description: { type: '/type/text', value: ' Arrakis ' },
    covers: [-1, 11481354],
    subjects: ['Science fiction', 42],
    authors: [{ author: { key: '/authors/OL79034A' } }, { author: { key: 'bad' } }],
  };
  assert.deepEqual(authorKeys(work), ['/authors/OL79034A']);
  const book = mapWork(work, { authors: ['Frank Herbert'], ratings: { summary: { average: 4.3242, count: 475 } } });
  assert.equal(book.description, 'Arrakis');
  assert.equal(book.coverId, 11481354);
  assert.deepEqual(book.subjects, ['Science fiction']);
  assert.equal(book.rating, 4.3);
  assert.equal(book.ratingCount, 475);
});

test('параметры запроса: страница, лимит 20, жанр и сортировка', () => {
  const params = searchParams({ query: ' dune ', genre: 'Fantasy', sort: 'rating', page: 3 });
  assert.equal(params.q, 'dune');
  assert.equal(params.subject, 'Fantasy');
  assert.equal(params.sort, 'rating');
  assert.equal(params.page, 3);
  assert.equal(params.limit, 20);
  assert.equal(searchParams({ ...DEFAULT_FILTERS, query: 'abc' }).sort, '');
});

test('пагинация и минимальная длина запроса', () => {
  assert.equal(totalPages(0), 1);
  assert.equal(totalPages(20), 1);
  assert.equal(totalPages(21), 2);
  assert.equal(totalPages(2146), 108);
  assert.equal(isQueryTooShort('ab'), true);
  assert.equal(isQueryTooShort('  abc  '), false);
});

test('разные сообщения для сети, 4xx и 5xx', () => {
  assert.match(describeError({ kind: 'network' }).title, /подключения/);
  assert.match(describeError({ status: 500 }, false).title, /подключения/);
  assert.match(describeError({ status: 422 }).title, /422/);
  assert.match(describeError({ status: 404 }).title, /404/);
  assert.match(describeError({ status: 503 }).title, /503/);
  assert.notEqual(describeError({ status: 422 }).title, describeError({ status: 503 }).title);
});

test('идентификаторы произведений Open Library', () => {
  assert.equal(workIdFromKey('/works/OL27482W'), 'OL27482W');
  assert.equal(isValidWorkId('OL27482W'), true);
  assert.equal(isValidWorkId('../etc'), false);
  assert.equal(isValidWorkId('OL1A'), false);
});

test('список желаемого: добавление, удаление, защита от мусора', () => {
  const book = { id: 'OL1W', title: 'A', author: 'B', year: 2000, coverId: null, rating: 4 };
  const list = Object.freeze([]);
  const added = toggleBook(list, book);
  assert.equal(added.length, 1);
  assert.equal(list.length, 0);
  assert.deepEqual(toggleBook(added, book), []);
  assert.deepEqual(removeBook(added, 'OL1W'), []);
  assert.deepEqual(sanitizeWishlist('oops'), []);
  assert.equal(sanitizeWishlist([book, book, { id: 'bad', title: 'x', author: 'y' }, null]).length, 1);
});

test('фильтры: проверка значений и синхронизация с location.hash', () => {
  assert.deepEqual(sanitizeFilters(null), { ...DEFAULT_FILTERS });
  assert.deepEqual(sanitizeFilters({ genre: 'Horror', sort: 'x', page: -2 }), { ...DEFAULT_FILTERS });
  const filters = { query: 'dune', genre: 'Fantasy', sort: 'new', page: 2 };
  assert.deepEqual(hashToFilters(filtersToHash(filters)), filters);
  assert.equal(hashToFilters('#my-list'), null);
});

test('debounce вызывает функцию один раз после паузы', async () => {
  let calls = 0;
  const fn = debounce(() => { calls += 1; }, 20);
  fn(); fn(); fn();
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(calls, 1);
});
