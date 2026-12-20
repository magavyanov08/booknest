import { searchBooks } from './api/books.js';
import { isAbortError } from './api/client.js';
import {
  DEFAULT_FILTERS,
  filtersToHash,
  hashToFilters,
  isQueryTooShort,
  sanitizeFilters,
} from './lib/books.js';
import { debounce } from './lib/debounce.js';
import { removeBook, sanitizeWishlist, toggleBook } from './lib/wishlist.js';
import { loadSaved, save } from './storage.js';
import { render } from './ui/render.js';

const SEARCH_DELAY_MS = 350;
const INITIAL_FILTERS = Object.freeze({ ...DEFAULT_FILTERS, query: 'tolkien' });

const $ = (selector) => document.querySelector(selector);

const view = {
  form: $('.filters__form'),
  results: $('.catalog__results'),
  count: $('[data-role="count"]'),
  panels: {
    loading: $('[data-state="loading"]'),
    success: $('[data-state="success"]'),
    empty: $('[data-state="empty"]'),
    error: $('[data-state="error"]'),
  },
  grid: $('[data-role="grid"]'),
  pageInfo: $('[data-role="page-info"]'),
  prev: $('[data-action="page-prev"]'),
  next: $('[data-action="page-next"]'),
  emptyTitle: $('[data-role="empty-title"]'),
  emptyText: $('[data-role="empty-text"]'),
  errorTitle: $('[data-role="error-title"]'),
  errorText: $('[data-role="error-text"]'),
  wishlistCount: $('[data-role="wishlist-count"]'),
  wishlistSummary: $('[data-role="wishlist-summary"]'),
  wishlistList: $('[data-role="wishlist-list"]'),
  wishlistActions: $('[data-role="wishlist-actions"]'),
  importInput: $('[data-role="import"]'),
  status: $('[data-role="status"]'),
};

const saved = loadSaved();

let state = {
  filters: sanitizeFilters(hashToFilters(location.hash) ?? saved.filters ?? INITIAL_FILTERS),
  status: 'loading',
  emptyReason: '',
  books: [],
  total: 0,
  error: null,
  online: navigator.onLine,
  wishlist: sanitizeWishlist(saved.wishlist),
};

let controller = null;

function setState(patch) {
  state = { ...state, ...patch };
  render(state, view);
  save(state);
  const hash = filtersToHash(state.filters);
  if (hash !== location.hash) {
    history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
  }
}

async function load() {
  controller?.abort();
  searchDebounced.cancel();

  if (isQueryTooShort(state.filters.query)) {
    controller = null;
    setState({ status: 'empty', emptyReason: 'short', books: [], total: 0, error: null });
    return;
  }

  const current = new AbortController();
  controller = current;
  setState({ status: 'loading', error: null });

  let next = null;
  try {
    const { books, total } = await searchBooks(state.filters, { signal: current.signal });
    next = books.length > 0
      ? { status: 'success', books, total, emptyReason: '' }
      : { status: 'empty', books: [], total: 0, emptyReason: 'nothing' };
  } catch (error) {
    if (!isAbortError(error)) {
      next = { status: 'error', error, books: [], total: 0 };
    }
  } finally {
    if (controller === current) {
      controller = null;
      if (next) setState(next);
    }
  }
}

const searchDebounced = debounce(load, SEARCH_DELAY_MS);

function readFilters() {
  const { q, genre, sort } = view.form.elements;
  return sanitizeFilters({ query: q.value, genre: genre.value, sort: sort.value, page: 1 });
}

function changePage(delta) {
  setState({ filters: { ...state.filters, page: Math.max(1, state.filters.page + delta) } });
  view.results.scrollIntoView({ block: 'start' });
  load();
}

function findBook(id) {
  return state.books.find((book) => book.id === id) ?? state.wishlist.find((book) => book.id === id);
}

function announce(message) {
  view.status.textContent = message;
}

function exportWishlist() {
  const data = JSON.stringify({ wishlist: state.wishlist }, null, 2);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'booknest-wishlist.json';
  link.click();
  URL.revokeObjectURL(url);
  announce('Список сохранён в файл booknest-wishlist.json.');
}

async function importWishlist(file) {
  try {
    const parsed = JSON.parse(await file.text());
    const wishlist = sanitizeWishlist(parsed?.wishlist);
    setState({ wishlist });
    announce(`Импортировано книг: ${wishlist.length}.`);
  } catch {
    announce('Не удалось прочитать файл: ожидается JSON, сохранённый кнопкой «Экспорт».');
  }
}

view.form.addEventListener('submit', (event) => {
  event.preventDefault();
  setState({ filters: readFilters() });
  load();
});

view.form.addEventListener('input', (event) => {
  setState({ filters: readFilters() });
  if (event.target.name === 'q') {
    searchDebounced();
  } else {
    load();
  }
});

view.form.addEventListener('reset', (event) => {
  event.preventDefault();
  view.form.elements.q.value = INITIAL_FILTERS.query;
  setState({ filters: { ...INITIAL_FILTERS } });
  load();
});

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const { id } = target.dataset;

  switch (target.dataset.action) {
    case 'toggle-wish': {
      const book = findBook(id);
      if (book) setState({ wishlist: toggleBook(state.wishlist, book) });
      break;
    }
    case 'remove-wish':
      setState({ wishlist: removeBook(state.wishlist, id) });
      break;
    case 'retry':
      load();
      break;
    case 'page-prev':
      changePage(-1);
      break;
    case 'page-next':
      changePage(1);
      break;
    case 'reset-filters':
      view.form.reset();
      break;
    case 'export':
      exportWishlist();
      break;
    default:
      break;
  }
});

view.importInput.addEventListener('change', () => {
  const [file] = view.importInput.files;
  if (file) importWishlist(file);
  view.importInput.value = '';
});

window.addEventListener('online', () => setState({ online: true }));
window.addEventListener('offline', () => setState({ online: false }));

window.addEventListener('hashchange', () => {
  const fromHash = hashToFilters(location.hash);
  if (fromHash) {
    setState({ filters: sanitizeFilters(fromHash) });
    load();
  }
});

view.form.elements.q.value = state.filters.query;
load();
