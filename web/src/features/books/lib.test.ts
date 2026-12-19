import { describe, expect, it } from 'vitest';
import { INITIAL_QUERY, paramsToQuery, queryToParams, sanitizeQuery, totalPages } from './lib';

describe('books lib', () => {
  it('считает число страниц', () => {
    expect(totalPages(0)).toBe(1);
    expect(totalPages(12)).toBe(1);
    expect(totalPages(13)).toBe(2);
  });

  it('очищает некорректные параметры', () => {
    expect(sanitizeQuery({ genre: 'horror', sort: 'random', page: '-3', availableOnly: 'yes' })).toEqual(INITIAL_QUERY);
    expect(sanitizeQuery(null)).toEqual(INITIAL_QUERY);
  });

  it('сериализует только отличающиеся от умолчаний значения', () => {
    expect(queryToParams(INITIAL_QUERY)).toEqual({});
    expect(queryToParams({ q: 'дюна', genre: 'sci-fi', availableOnly: true, sort: '-year', page: 2 })).toEqual({
      q: 'дюна',
      genre: 'sci-fi',
      availableOnly: 'true',
      sort: '-year',
      page: '2',
    });
  });

  it('восстанавливает запрос из строки адреса', () => {
    const query = paramsToQuery(new URLSearchParams('q=толстой&genre=classic&page=3'));
    expect(query).toEqual({ ...INITIAL_QUERY, q: 'толстой', genre: 'classic', page: 3 });
  });
});
