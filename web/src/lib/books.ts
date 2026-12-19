import type {
  Book,
  BookDetails,
  ErrorInfo,
  ErrorMessage,
  Filters,
  GenreKey,
  SearchResult,
  SortOption,
} from '../types';

export const PAGE_SIZE = 20;
export const MIN_QUERY_LENGTH = 3;
export const SEARCH_DELAY_MS = 350;

export const GENRES: readonly { value: GenreKey; label: string }[] = [
  { value: '', label: 'Все жанры' },
  { value: 'Classic Literature', label: 'Классика' },
  { value: 'Science fiction', label: 'Научная фантастика' },
  { value: 'Fantasy', label: 'Фэнтези' },
  { value: 'Dystopias', label: 'Антиутопия' },
  { value: 'Detective and mystery stories', label: 'Детектив' },
];

export const SORTS: readonly { value: SortOption; label: string; api: string }[] = [
  { value: 'relevance', label: 'По релевантности', api: '' },
  { value: 'new', label: 'Сначала новые', api: 'new' },
  { value: 'rating', label: 'По рейтингу', api: 'rating' },
];

export const INITIAL_FILTERS: Filters = Object.freeze({
  query: 'tolkien',
  genre: '',
  sort: 'relevance',
  page: 1,
});

interface SearchDoc {
  key?: unknown;
  title?: unknown;
  author_name?: unknown;
  first_publish_year?: unknown;
  cover_i?: unknown;
  ratings_average?: unknown;
  edition_count?: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isPositiveInt = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) > 0;

const roundRating = (value: number) => Math.round(value * 10) / 10;

export function workIdFromKey(key: unknown): string {
  const match = /OL\d+W/.exec(String(key));
  return match ? match[0] : '';
}

export function isValidWorkId(id: string): boolean {
  return /^OL\d+W$/.test(id);
}

export function mapSearchDoc(doc: SearchDoc): Book {
  const authors = Array.isArray(doc.author_name)
    ? doc.author_name.filter((name): name is string => typeof name === 'string')
    : [];
  return {
    id: workIdFromKey(doc.key),
    title: typeof doc.title === 'string' ? doc.title : 'Без названия',
    author: authors.length > 0 ? authors.join(', ') : 'Автор неизвестен',
    year: Number.isInteger(doc.first_publish_year) ? (doc.first_publish_year as number) : null,
    coverId: isPositiveInt(doc.cover_i) ? doc.cover_i : null,
    rating: typeof doc.ratings_average === 'number' ? roundRating(doc.ratings_average) : null,
    editions: Number.isInteger(doc.edition_count) ? (doc.edition_count as number) : null,
  };
}

export function mapSearchResponse(data: unknown): SearchResult {
  if (!isRecord(data)) return { total: 0, books: [] };
  const docs: unknown[] = Array.isArray(data.docs) ? data.docs : [];
  const books = docs
    .filter(isRecord)
    .map((doc) => mapSearchDoc(doc))
    .filter((book) => book.id !== '');
  const total = Number.isInteger(data.numFound) ? (data.numFound as number) : books.length;
  return { total, books };
}

function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (isRecord(value) && typeof value.value === 'string') return value.value;
  return '';
}

export function authorKeys(work: unknown): string[] {
  if (!isRecord(work) || !Array.isArray(work.authors)) return [];
  const list: unknown[] = work.authors;
  return list
    .map((entry) => (isRecord(entry) && isRecord(entry.author) ? entry.author.key : undefined))
    .filter((key): key is string => typeof key === 'string' && /^\/authors\/OL\d+A$/.test(key));
}

export function mapWork(work: unknown, authors: string[], ratings: unknown): BookDetails {
  const source = isRecord(work) ? work : {};
  const covers: unknown[] = Array.isArray(source.covers) ? source.covers : [];
  const subjects: unknown[] = Array.isArray(source.subjects) ? source.subjects : [];
  const summary = isRecord(ratings) && isRecord(ratings.summary) ? ratings.summary : null;
  return {
    id: workIdFromKey(source.key),
    title: typeof source.title === 'string' ? source.title : 'Без названия',
    description: textOf(source.description).trim(),
    year: typeof source.first_publish_date === 'string' ? source.first_publish_date : null,
    coverId: covers.find(isPositiveInt) ?? null,
    subjects: subjects.filter((s): s is string => typeof s === 'string').slice(0, 8),
    authors,
    rating: summary && typeof summary.average === 'number' ? roundRating(summary.average) : null,
    ratingCount: summary && Number.isInteger(summary.count) ? (summary.count as number) : 0,
    ratingsFailed: ratings === null,
  };
}

export function totalPages(total: number, pageSize = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function isQueryTooShort(query: string): boolean {
  return query.trim().length < MIN_QUERY_LENGTH;
}

export function searchParams({ query, genre, sort, page }: Filters): Record<string, string | number> {
  return {
    q: query.trim(),
    subject: genre,
    sort: SORTS.find((option) => option.value === sort)?.api ?? '',
    page,
    limit: PAGE_SIZE,
    fields: 'key,title,author_name,first_publish_year,cover_i,ratings_average,edition_count',
  };
}

export function describeError(error: ErrorInfo, online = true): ErrorMessage {
  if (!online || error.kind === 'network') {
    return { title: 'Нет подключения к интернету', text: 'Проверьте соединение и нажмите «Повторить».' };
  }
  const { status } = error;
  if (status === 404) {
    return { title: 'Не найдено (код 404)', text: 'Запрошенный адрес не существует на сервере Open Library.' };
  }
  if (status >= 400 && status < 500) {
    return {
      title: `Некорректный запрос (код ${status})`,
      text: 'Сервер не принял параметры запроса. Измените запрос и попробуйте снова.',
    };
  }
  if (status >= 500) {
    return {
      title: `Сервер Open Library недоступен (код ${status})`,
      text: 'Проблема на стороне сервера. Повторите попытку через несколько секунд.',
    };
  }
  return { title: 'Не удалось загрузить данные', text: 'Ответ сервера не удалось обработать. Повторите попытку.' };
}

const isGenre = (value: unknown): value is GenreKey => GENRES.some((genre) => genre.value === value);
const isSort = (value: unknown): value is SortOption => SORTS.some((sort) => sort.value === value);

export function sanitizeFilters(value: unknown, fallback: Filters = INITIAL_FILTERS): Filters {
  if (!isRecord(value)) return { ...fallback };
  const page = Number(value.page);
  return {
    query: typeof value.query === 'string' ? value.query.slice(0, 100) : fallback.query,
    genre: isGenre(value.genre) ? value.genre : '',
    sort: isSort(value.sort) ? value.sort : 'relevance',
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

export function filtersToHash(filters: Filters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.genre) params.set('genre', filters.genre);
  if (filters.sort !== 'relevance') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `#${query}` : '';
}

export function hashToFilters(hash: string): Filters | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const known = ['q', 'genre', 'sort', 'page'];
  if (![...params.keys()].some((key) => known.includes(key))) return null;
  return sanitizeFilters({
    query: params.get('q') ?? '',
    genre: params.get('genre') ?? '',
    sort: params.get('sort') ?? 'relevance',
    page: Number(params.get('page') ?? 1),
  });
}
