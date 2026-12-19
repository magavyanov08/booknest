import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupByGenre } from '../../drills/groupByGenre.js';
import { averageRating } from '../../drills/averageRating.js';
import { topN } from '../../drills/topN.js';
import { debounce } from '../../drills/debounce.js';
import { readJson } from '../../drills/readJson.js';
import { formatDate } from '../../drills/formatDate.js';
import { parseQuery } from '../../drills/parseQuery.js';
import { paginate } from '../../drills/paginate.js';

const books = Object.freeze([
  Object.freeze({ id: 1, title: 'Дюна', genre: 'sci-fi', rating: 4.8 }),
  Object.freeze({ id: 2, title: 'Солярис', genre: 'sci-fi', rating: 4.6 }),
  Object.freeze({ id: 3, title: 'Хоббит', genre: 'fantasy', rating: 4.7 }),
  Object.freeze({ id: 4, title: 'Мы', genre: 'dystopia', rating: null }),
]);

function memoryStorage(entries = {}) {
  const data = new Map(Object.entries(entries));
  return { getItem: (key) => (data.has(key) ? data.get(key) : null) };
}

test('groupByGenre группирует и не мутирует входной массив', () => {
  const groups = groupByGenre(books);
  assert.deepEqual(Object.keys(groups), ['sci-fi', 'fantasy', 'dystopia']);
  assert.equal(groups['sci-fi'].length, 2);
  assert.deepEqual(groupByGenre([]), {});
});

test('averageRating считает только оценённые книги', () => {
  assert.equal(averageRating(books), 4.7);
  assert.equal(averageRating([]), null);
  assert.equal(averageRating([{ rating: null }]), null);
});

test('topN возвращает лучшие N без изменения порядка исходника', () => {
  assert.deepEqual(topN(books, 2).map((b) => b.id), [1, 3]);
  assert.deepEqual(topN(books, 0), []);
  assert.equal(topN(books, 10).length, 3);
  assert.deepEqual(books.map((b) => b.id), [1, 2, 3, 4]);
});

test('debounce вызывает функцию один раз с последними аргументами', async () => {
  const calls = [];
  const fn = debounce((value) => calls.push(value), 20);
  fn('a');
  fn('ab');
  fn('abc');
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(calls, ['abc']);
  fn('x');
  fn.cancel();
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.deepEqual(calls, ['abc']);
});

test('readJson не падает на испорченных данных', () => {
  const storage = memoryStorage({ ok: '[1,2]', broken: '{oops', wrong: '"text"' });
  assert.deepEqual(readJson(storage, 'ok', []), [1, 2]);
  assert.deepEqual(readJson(storage, 'broken', []), []);
  assert.deepEqual(readJson(storage, 'wrong', []), []);
  assert.deepEqual(readJson(storage, 'missing', { a: 1 }), { a: 1 });
  const failing = { getItem: () => { throw new Error('SecurityError'); } };
  assert.equal(readJson(failing, 'x', 0), 0);
});

test('formatDate форматирует дату по-русски', () => {
  assert.equal(formatDate('2026-12-19'), '19 декабря 2026 г.');
  assert.equal(formatDate(new Date(Date.UTC(2025, 8, 5))), '5 сентября 2025 г.');
  assert.equal(formatDate('не дата'), '');
});

test('parseQuery разбирает строку параметров', () => {
  assert.deepEqual(parseQuery('?q=dune&page=2'), { q: 'dune', page: '2' });
  assert.deepEqual(parseQuery('#genre=a&genre=b&genre=c'), { genre: ['a', 'b', 'c'] });
  assert.deepEqual(parseQuery('q=%D0%BB%D0%B5%D0%BC+%D1%81'), { q: 'лем с' });
  assert.deepEqual(parseQuery(''), {});
});

test('paginate делит список на страницы и ограничивает номер', () => {
  const items = Object.freeze(Array.from({ length: 45 }, (_, i) => i + 1));
  assert.deepEqual(paginate(items, 1, 20), { items: items.slice(0, 20), page: 1, pages: 3, hasPrev: false, hasNext: true });
  assert.equal(paginate(items, 3, 20).items.length, 5);
  assert.equal(paginate(items, 99, 20).page, 3);
  assert.equal(paginate([], 1, 20).pages, 1);
});
