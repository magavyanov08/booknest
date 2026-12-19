export const PAGE_SIZE = 20;
export const MIN_QUERY_LENGTH = 3;

export const SORT_OPTIONS = Object.freeze({
  relevance: '',
  new: 'new',
  rating: 'rating',
});

export const GENRES = Object.freeze({
  'Classic Literature': 'Классика',
  'Science fiction': 'Научная фантастика',
  Fantasy: 'Фэнтези',
  Dystopias: 'Антиутопия',
  'Detective and mystery stories': 'Детектив',
});

export const DEFAULT_FILTERS = Object.freeze({
  query: '',
  genre: '',
  sort: 'relevance',
  page: 1,
});

export function workIdFromKey(key) {
  const match = /OL\d+W/.exec(String(key));
  return match ? match[0] : '';
}

export function isValidWorkId(id) {
  return /^OL\d+W$/.test(String(id));
}

export function mapSearchDoc(doc) {
  return {
    id: workIdFromKey(doc.key),
    title: doc.title ?? 'Без названия',
    author: Array.isArray(doc.author_name) && doc.author_name.length > 0 ? doc.author_name.join(', ') : 'Автор неизвестен',
    year: Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null,
    coverId: Number.isInteger(doc.cover_i) && doc.cover_i > 0 ? doc.cover_i : null,
    rating: typeof doc.ratings_average === 'number' ? Math.round(doc.ratings_average * 10) / 10 : null,
    editions: Number.isInteger(doc.edition_count) ? doc.edition_count : null,
  };
}

export function mapSearchResponse(data) {
  const docs = Array.isArray(data?.docs) ? data.docs : [];
  const total = Number.isInteger(data?.numFound) ? data.numFound : docs.length;
  return {
    total,
    books: docs.map(mapSearchDoc).filter((book) => book.id !== ''),
  };
}

export function textOf(value) {
  if (typeof value === 'string') return value;
  if (value && typeof value.value === 'string') return value.value;
  return '';
}

export function mapWork(work, { authors = [], ratings = null } = {}) {
  const covers = Array.isArray(work?.covers) ? work.covers.filter((id) => Number.isInteger(id) && id > 0) : [];
  const subjects = Array.isArray(work?.subjects) ? work.subjects.filter((s) => typeof s === 'string') : [];
  const average = ratings?.summary?.average;
  return {
    id: workIdFromKey(work?.key),
    title: work?.title ?? 'Без названия',
    description: textOf(work?.description).trim(),
    year: work?.first_publish_date ?? null,
    coverId: covers[0] ?? null,
    subjects: subjects.slice(0, 8),
    authors,
    rating: typeof average === 'number' ? Math.round(average * 10) / 10 : null,
    ratingCount: Number.isInteger(ratings?.summary?.count) ? ratings.summary.count : 0,
  };
}

export function authorKeys(work) {
  const list = Array.isArray(work?.authors) ? work.authors : [];
  return list
    .map((entry) => entry?.author?.key)
    .filter((key) => typeof key === 'string' && /^\/authors\/OL\d+A$/.test(key));
}

export function totalPages(total, pageSize = PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function searchParams({ query, genre, sort, page }) {
  return {
    q: query.trim(),
    subject: genre,
    sort: SORT_OPTIONS[sort] ?? '',
    page,
    limit: PAGE_SIZE,
    fields: 'key,title,author_name,first_publish_year,cover_i,ratings_average,edition_count',
  };
}

export function isQueryTooShort(query) {
  return query.trim().length < MIN_QUERY_LENGTH;
}

export function describeError(error, online = true) {
  if (!online || error?.kind === 'network') {
    return {
      title: 'Нет подключения к интернету',
      text: 'Проверьте соединение и нажмите «Повторить».',
    };
  }
  const status = error?.status ?? 0;
  if (status === 404) {
    return {
      title: 'Не найдено (код 404)',
      text: 'Запрошенный адрес не существует на сервере Open Library.',
    };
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
  return {
    title: 'Не удалось загрузить данные',
    text: 'Ответ сервера не удалось обработать. Повторите попытку.',
  };
}

export function sanitizeFilters(value) {
  const source = value && typeof value === 'object' ? value : {};
  const page = Number(source.page);
  return {
    query: typeof source.query === 'string' ? source.query.slice(0, 100) : DEFAULT_FILTERS.query,
    genre: typeof source.genre === 'string' && Object.hasOwn(GENRES, source.genre) ? source.genre : DEFAULT_FILTERS.genre,
    sort: Object.hasOwn(SORT_OPTIONS, source.sort) ? source.sort : DEFAULT_FILTERS.sort,
    page: Number.isInteger(page) && page >= 1 ? page : DEFAULT_FILTERS.page,
  };
}

export function filtersToHash(filters) {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.genre) params.set('genre', filters.genre);
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `#${query}` : '';
}

export function hashToFilters(hash) {
  const params = new URLSearchParams(String(hash).replace(/^#/, ''));
  const known = ['q', 'genre', 'sort', 'page'];
  if (![...params.keys()].some((key) => known.includes(key))) return null;
  return {
    query: params.get('q') ?? '',
    genre: params.get('genre') ?? '',
    sort: params.get('sort') ?? DEFAULT_FILTERS.sort,
    page: Number(params.get('page') ?? 1),
  };
}
