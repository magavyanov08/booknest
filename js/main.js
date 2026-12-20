import { BOOKS, GENRES } from './data/books.js';
import {
  DEFAULT_FILTERS,
  filtersToHash,
  hashToFilters,
  pickBooks,
  removeId,
  sanitizeFilters,
  sanitizeIds,
  selectBooks,
  toggleId,
} from './lib/books.js';
import { loadSaved, save } from './storage.js';
import { render } from './ui/render.js';

const view = {
  form: document.querySelector('.filters__form'),
  count: document.querySelector('[data-role="count"]'),
  grid: document.querySelector('[data-role="grid"]'),
  empty: document.querySelector('[data-role="empty"]'),
  wishlistCount: document.querySelector('[data-role="wishlist-count"]'),
  wishlistSummary: document.querySelector('[data-role="wishlist-summary"]'),
  wishlistList: document.querySelector('[data-role="wishlist-list"]'),
  wishlistActions: document.querySelector('[data-role="wishlist-actions"]'),
  importInput: document.querySelector('[data-role="import"]'),
  status: document.querySelector('[data-role="status"]'),
};

function derive({ filters, wishlist }) {
  return {
    filters,
    wishlist,
    visible: selectBooks(BOOKS, filters),
    wishlistBooks: pickBooks(BOOKS, wishlist),
  };
}

function initialState() {
  const saved = loadSaved();
  const fromHash = hashToFilters(location.hash);
  return derive({
    filters: sanitizeFilters(fromHash ?? saved.filters, GENRES),
    wishlist: sanitizeIds(saved.wishlist, BOOKS),
  });
}

let state = initialState();

function update(patch) {
  state = derive({ ...state, ...patch });
  render(state, view);
  save(state);
  const hash = filtersToHash(state.filters);
  if (hash !== location.hash && !(hash === '' && location.hash === '')) {
    history.replaceState(null, '', `${location.pathname}${location.search}${hash}`);
  }
}

function readFilters(form) {
  const { q, genre, sort, available } = form.elements;
  return sanitizeFilters({
    query: q.value,
    genre: genre.value,
    sort: sort.value,
    onlyAvailable: available.checked,
  }, GENRES);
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
    const ids = sanitizeIds(parsed?.wishlist, BOOKS);
    update({ wishlist: ids });
    announce(`Импортировано книг: ${ids.length}.`);
  } catch {
    announce('Не удалось прочитать файл: ожидается JSON, сохранённый кнопкой «Экспорт».');
  }
}

view.form.addEventListener('input', () => update({ filters: readFilters(view.form) }));
view.form.addEventListener('submit', (event) => event.preventDefault());
view.form.addEventListener('reset', (event) => {
  event.preventDefault();
  update({ filters: { ...DEFAULT_FILTERS } });
});

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const id = Number(target.dataset.id);

  switch (target.dataset.action) {
    case 'toggle-wish':
      update({ wishlist: toggleId(state.wishlist, id) });
      break;
    case 'remove-wish':
      update({ wishlist: removeId(state.wishlist, id) });
      break;
    case 'reset-filters':
      update({ filters: { ...DEFAULT_FILTERS } });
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

window.addEventListener('hashchange', () => {
  const fromHash = hashToFilters(location.hash);
  if (fromHash) update({ filters: sanitizeFilters(fromHash, GENRES) });
});

update({});
