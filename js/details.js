import { getBookDetails } from './api/books.js';
import { isAbortError } from './api/client.js';
import { describeError, isValidWorkId } from './lib/books.js';
import { hasBook, sanitizeWishlist, toggleBook } from './lib/wishlist.js';
import { loadSaved, save } from './storage.js';
import { createCover } from './ui/render.js';

const $ = (selector) => document.querySelector(selector);

const view = {
  panels: {
    loading: $('[data-state="loading"]'),
    success: $('[data-state="success"]'),
    error: $('[data-state="error"]'),
  },
  crumb: $('[data-role="crumb"]'),
  title: $('[data-role="title"]'),
  authors: $('[data-role="authors"]'),
  cover: $('[data-role="cover"]'),
  specs: $('[data-role="specs"]'),
  description: $('[data-role="description"]'),
  subjects: $('[data-role="subjects"]'),
  source: $('[data-role="source"]'),
  wish: $('[data-action="toggle-wish"]'),
  retry: $('[data-action="retry"]'),
  errorTitle: $('[data-role="error-title"]'),
  errorText: $('[data-role="error-text"]'),
  wishlistCount: $('[data-role="wishlist-count"]'),
};

const id = new URLSearchParams(location.search).get('id') ?? '';
const saved = loadSaved();

let state = {
  status: 'loading',
  book: null,
  error: null,
  wishlist: sanitizeWishlist(saved.wishlist),
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function render() {
  const { status, book, error, wishlist } = state;
  for (const [name, panel] of Object.entries(view.panels)) panel.hidden = name !== status;
  view.wishlistCount.textContent = String(wishlist.length);

  if (status === 'success') {
    document.title = `${book.title} — BookNest`;
    view.crumb.textContent = book.title;
    view.title.textContent = book.title;
    view.authors.textContent = book.authors.length > 0
      ? `Автор: ${book.authors.join(', ')}`
      : 'Автор не указан';
    view.cover.replaceChildren(createCover(book, 'book__image'));

    const rows = [
      ['Рейтинг', book.rating === null ? 'нет оценок' : `${book.rating.toFixed(1)} (оценок: ${book.ratingCount})`],
      ['Идентификатор', book.id],
    ];
    if (book.year) rows.unshift(['Первая публикация', book.year]);
    if (book.ratingsFailed) rows.push(['Примечание', 'Рейтинг временно недоступен']);
    view.specs.replaceChildren(...rows.flatMap(([term, value]) => [element('dt', '', term), element('dd', '', value)]));

    view.description.textContent = book.description || 'Описание в Open Library отсутствует.';
    view.subjects.replaceChildren(...book.subjects.map((subject) => element('li', 'tags__item', subject)));
    view.subjects.parentElement.hidden = book.subjects.length === 0;
    view.source.href = `https://openlibrary.org/works/${book.id}`;

    const inList = hasBook(wishlist, book.id);
    view.wish.textContent = inList ? 'В моём списке' : 'Хочу прочитать';
    view.wish.setAttribute('aria-pressed', String(inList));
    view.wish.classList.toggle('card__wish--active', inList);
  }

  if (status === 'error') {
    const notFound = error?.status === 404;
    const message = notFound
      ? { title: 'Книга не найдена', text: 'Книги с таким идентификатором нет в Open Library. Вернитесь в каталог и выберите другую.' }
      : describeError(error, navigator.onLine);
    document.title = `${message.title} — BookNest`;
    view.errorTitle.textContent = message.title;
    view.errorText.textContent = message.text;
    view.retry.hidden = notFound;
  }
}

function setState(patch) {
  state = { ...state, ...patch };
  render();
}

let controller = null;

async function load() {
  controller?.abort();
  if (!isValidWorkId(id)) {
    setState({ status: 'error', error: { status: 404 } });
    return;
  }

  const current = new AbortController();
  controller = current;
  setState({ status: 'loading', error: null });

  let next = null;
  try {
    const book = await getBookDetails(id, { signal: current.signal });
    next = { status: 'success', book };
  } catch (error) {
    if (!isAbortError(error)) next = { status: 'error', error };
  } finally {
    if (controller === current) {
      controller = null;
      if (next) setState(next);
    }
  }
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  if (target.dataset.action === 'retry') load();
  if (target.dataset.action === 'toggle-wish' && state.book) {
    const book = { ...state.book, author: state.book.authors.join(', ') || 'Автор неизвестен' };
    setState({ wishlist: toggleBook(state.wishlist, book) });
    save({ filters: loadSaved().filters, wishlist: state.wishlist });
  }
});

load();
