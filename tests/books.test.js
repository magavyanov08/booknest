import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKS, GENRES } from '../js/data/books.js';
import {
  DEFAULT_FILTERS,
  filterBooks,
  filtersToHash,
  hashToFilters,
  sanitizeFilters,
  sanitizeIds,
  selectBooks,
  sortBooks,
  splitByQuery,
  toggleId,
} from '../js/lib/books.js';

test('набор данных: 40 книг, 5 жанров, все поля на месте', () => {
  assert.equal(BOOKS.length, 40);
  assert.equal(new Set(BOOKS.map((b) => b.genre)).size, 5);
  for (const book of BOOKS) {
    assert.deepEqual(Object.keys(book).sort(), ['author', 'available', 'genre', 'id', 'rating', 'title', 'year']);
    assert.ok(Object.hasOwn(GENRES, book.genre));
  }
});

test('поиск регистронезависимый, по названию и автору, ё = е', () => {
  assert.deepEqual(filterBooks(BOOKS, { query: 'ДЮНА' }).map((b) => b.id), [10]);
  assert.equal(filterBooks(BOOKS, { query: 'оруэлл' }).length, 2);
  assert.equal(filterBooks(BOOKS, { query: 'федор' }).length, 2);
  assert.equal(filterBooks(BOOKS, { query: '   ' }).length, 40);
  assert.equal(filterBooks(BOOKS, { query: 'такой книги нет' }).length, 0);
});

test('фильтры работают в комбинации', () => {
  const result = filterBooks(BOOKS, { query: 'толкин', genre: 'fantasy', onlyAvailable: true });
  assert.deepEqual(result.map((b) => b.id), [19]);
});

test('сортировка не мутирует исходный массив', () => {
  const input = [...BOOKS];
  const sorted = sortBooks(input, 'year');
  assert.notEqual(sorted, input);
  assert.deepEqual(input, [...BOOKS]);
  assert.equal(sorted[0].year, Math.max(...BOOKS.map((b) => b.year)));
  assert.equal(sortBooks(BOOKS, 'rating')[0].rating, 4.9);
  assert.equal(sortBooks(BOOKS, 'title')[0].title, '1984');
});

test('selectBooks на трёх наборах входных данных', () => {
  assert.equal(selectBooks(BOOKS, DEFAULT_FILTERS).length, 40);
  assert.equal(selectBooks([], DEFAULT_FILTERS).length, 0);
  assert.deepEqual(selectBooks(BOOKS, { ...DEFAULT_FILTERS, genre: 'detective', sort: 'year' }).map((b) => b.year)[0], 2005);
});

test('toggleId добавляет и убирает id, не мутируя массив', () => {
  const ids = Object.freeze([1, 2]);
  assert.deepEqual(toggleId(ids, 3), [1, 2, 3]);
  assert.deepEqual(toggleId(ids, 1), [2]);
});

test('защита от испорченных данных из localStorage', () => {
  assert.deepEqual(sanitizeFilters(null, GENRES), { ...DEFAULT_FILTERS });
  assert.deepEqual(sanitizeFilters({ genre: 'horror', sort: 'x', onlyAvailable: 'yes' }, GENRES), { ...DEFAULT_FILTERS });
  assert.deepEqual(sanitizeIds('oops', BOOKS), []);
  assert.deepEqual(sanitizeIds([1, 1, 999, '2', 3], BOOKS), [1, 3]);
});

test('подсветка делит текст на части без HTML', () => {
  assert.deepEqual(splitByQuery('Мастер и Маргарита', 'мар'), [
    { text: 'Мастер и ', match: false },
    { text: 'Мар', match: true },
    { text: 'гарита', match: false },
  ]);
});

test('фильтры синхронизируются с location.hash', () => {
  const filters = { query: 'лем', genre: 'sci-fi', sort: 'rating', onlyAvailable: true };
  assert.deepEqual(hashToFilters(filtersToHash(filters)), filters);
  assert.equal(hashToFilters('#my-list'), null);
  assert.equal(filtersToHash(DEFAULT_FILTERS), '');
});
