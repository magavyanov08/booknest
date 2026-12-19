import type { BookQuery, BookSort, Genre } from './types';

export const PAGE_SIZE = 12;
export const SEARCH_DELAY_MS = 400;

export const GENRES: readonly { value: Genre; label: string }[] = [
  { value: 'classic', label: 'Классика' },
  { value: 'sci-fi', label: 'Научная фантастика' },
  { value: 'fantasy', label: 'Фэнтези' },
  { value: 'dystopia', label: 'Антиутопия' },
  { value: 'detective', label: 'Детектив' },
];

export const SORTS: readonly { value: BookSort; label: string }[] = [
  { value: 'title', label: 'По названию' },
  { value: '-year', label: 'Сначала новые' },
  { value: 'year', label: 'Сначала старые' },
  { value: '-rating', label: 'По рейтингу' },
];

export const INITIAL_QUERY: BookQuery = { q: '', genre: '', availableOnly: false, sort: 'title', page: 1 };

export function genreLabel(genre: Genre): string {
  return GENRES.find((item) => item.value === genre)?.label ?? genre;
}

export function isGenre(value: unknown): value is Genre {
  return GENRES.some((item) => item.value === value);
}

export function isSort(value: unknown): value is BookSort {
  return SORTS.some((item) => item.value === value);
}

export function totalPages(total: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size));
}

function toPage(value: unknown): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

export function sanitizeQuery(value: unknown): BookQuery {
  if (typeof value !== 'object' || value === null) return { ...INITIAL_QUERY };
  const source = value as Record<string, unknown>;
  return {
    q: typeof source.q === 'string' ? source.q.slice(0, 100) : '',
    genre: isGenre(source.genre) ? source.genre : '',
    availableOnly: source.availableOnly === true || source.availableOnly === 'true',
    sort: isSort(source.sort) ? source.sort : INITIAL_QUERY.sort,
    page: toPage(source.page),
  };
}

export function queryToParams(query: BookQuery): Record<string, string> {
  const params: Record<string, string> = {};
  if (query.q) params.q = query.q;
  if (query.genre) params.genre = query.genre;
  if (query.availableOnly) params.availableOnly = 'true';
  if (query.sort !== INITIAL_QUERY.sort) params.sort = query.sort;
  if (query.page > 1) params.page = String(query.page);
  return params;
}

export function paramsToQuery(params: URLSearchParams): BookQuery {
  return sanitizeQuery(Object.fromEntries(params.entries()));
}

export function sameQuery(a: BookQuery, b: BookQuery): boolean {
  return a.q === b.q && a.genre === b.genre && a.availableOnly === b.availableOnly && a.sort === b.sort && a.page === b.page;
}

export function parseBookId(raw: string | undefined): number | null {
  if (raw === undefined || !/^\d{1,9}$/.test(raw)) return null;
  const id = Number(raw);
  return id >= 1 ? id : null;
}
