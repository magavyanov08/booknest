export const SORT_OPTIONS = Object.freeze(['title', 'year', 'rating']);

export const DEFAULT_FILTERS = Object.freeze({
  query: '',
  genre: '',
  sort: 'title',
  onlyAvailable: false,
});

export function normalize(text) {
  return String(text).trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

export function matchesQuery(book, query) {
  const needle = normalize(query);
  if (needle === '') return true;
  return normalize(book.title).includes(needle) || normalize(book.author).includes(needle);
}

export function filterBooks(books, { query = '', genre = '', onlyAvailable = false } = {}) {
  return books.filter((book) =>
    matchesQuery(book, query)
    && (genre === '' || book.genre === genre)
    && (!onlyAvailable || book.available));
}

const comparators = {
  title: (a, b) => a.title.localeCompare(b.title, 'ru'),
  year: (a, b) => b.year - a.year || a.title.localeCompare(b.title, 'ru'),
  rating: (a, b) => b.rating - a.rating || a.title.localeCompare(b.title, 'ru'),
};

export function sortBooks(books, sort = 'title') {
  const compare = comparators[sort] ?? comparators.title;
  return [...books].sort(compare);
}

export function selectBooks(books, filters) {
  return sortBooks(filterBooks(books, filters), filters.sort);
}

export function toggleId(ids, id) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

export function removeId(ids, id) {
  return ids.filter((item) => item !== id);
}

export function pickBooks(books, ids) {
  return ids
    .map((id) => books.find((book) => book.id === id))
    .filter(Boolean);
}

export function splitByQuery(text, query) {
  const needle = normalize(query);
  if (needle === '') return [{ text, match: false }];
  const haystack = normalize(text);
  const parts = [];
  let from = 0;
  let index = haystack.indexOf(needle, from);
  while (index !== -1) {
    if (index > from) parts.push({ text: text.slice(from, index), match: false });
    parts.push({ text: text.slice(index, index + needle.length), match: true });
    from = index + needle.length;
    index = haystack.indexOf(needle, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
}

export function sanitizeFilters(value, genres) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    query: typeof source.query === 'string' ? source.query.slice(0, 100) : DEFAULT_FILTERS.query,
    genre: typeof source.genre === 'string' && Object.hasOwn(genres, source.genre) ? source.genre : DEFAULT_FILTERS.genre,
    sort: SORT_OPTIONS.includes(source.sort) ? source.sort : DEFAULT_FILTERS.sort,
    onlyAvailable: source.onlyAvailable === true,
  };
}

export function sanitizeIds(value, books) {
  if (!Array.isArray(value)) return [];
  const known = new Set(books.map((book) => book.id));
  return [...new Set(value)].filter((id) => Number.isInteger(id) && known.has(id));
}

export function filtersToHash(filters) {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.genre) params.set('genre', filters.genre);
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('sort', filters.sort);
  if (filters.onlyAvailable) params.set('available', '1');
  const query = params.toString();
  return query ? `#${query}` : '';
}

export function hashToFilters(hash) {
  const params = new URLSearchParams(String(hash).replace(/^#/, ''));
  const known = ['q', 'genre', 'sort', 'available'];
  if (![...params.keys()].some((key) => known.includes(key))) return null;
  return {
    query: params.get('q') ?? '',
    genre: params.get('genre') ?? '',
    sort: params.get('sort') ?? DEFAULT_FILTERS.sort,
    onlyAvailable: params.get('available') === '1',
  };
}
