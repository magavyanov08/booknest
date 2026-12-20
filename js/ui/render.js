import { GENRES } from '../data/books.js';
import { splitByQuery } from '../lib/books.js';

const pluralRules = new Intl.PluralRules('ru');
const BOOK_FORMS = { one: 'книга', few: 'книги', many: 'книг', other: 'книги' };

function pluralBooks(count) {
  return `${count} ${BOOK_FORMS[pluralRules.select(count)]}`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function highlighted(tag, className, text, query) {
  const node = element(tag, className);
  for (const part of splitByQuery(text, query)) {
    node.append(part.match ? element('mark', 'highlight', part.text) : document.createTextNode(part.text));
  }
  return node;
}

function createCard(book, { query, inWishlist }) {
  const item = element('li');
  const card = element('article', 'card');

  const cover = element('figure', `card__cover card__cover--${book.genre}`);
  cover.append(element('span', 'card__cover-title', book.title));
  cover.setAttribute('aria-hidden', 'true');

  const title = highlighted('h3', 'card__title', book.title, query);
  const meta = highlighted('p', 'card__meta', book.author, query);
  meta.append(document.createTextNode(`, ${book.year}`));

  const details = element('dl', 'card__details');
  const rows = [
    ['Жанр', GENRES[book.genre]],
    ['Рейтинг', book.rating.toFixed(1)],
    ['Наличие', book.available ? 'Есть свободный экземпляр' : 'Нет свободных экземпляров'],
  ];
  for (const [term, value] of rows) {
    details.append(element('dt', '', term), element('dd', '', value));
  }

  const actions = element('p', 'card__actions');
  const button = element('button', `button card__wish${inWishlist ? ' card__wish--active' : ''}`, inWishlist ? 'В моём списке' : 'Хочу прочитать');
  button.type = 'button';
  button.dataset.action = 'toggle-wish';
  button.dataset.id = String(book.id);
  button.setAttribute('aria-pressed', String(inWishlist));
  button.setAttribute('aria-label', `${inWishlist ? 'Убрать из списка' : 'Добавить в список'}: ${book.title}`);
  actions.append(button);

  card.append(cover, title, meta, details, actions);
  item.append(card);
  return item;
}

function createWishlistItem(book) {
  const item = element('li', 'wishlist__item');
  const text = element('span', 'wishlist__title', `${book.title} — ${book.author}`);
  const remove = element('button', 'button button--ghost wishlist__remove', 'Удалить');
  remove.type = 'button';
  remove.dataset.action = 'remove-wish';
  remove.dataset.id = String(book.id);
  remove.setAttribute('aria-label', `Удалить из списка: ${book.title}`);
  item.append(text, remove);
  return item;
}

function syncForm(form, filters) {
  const { q, genre, sort, available } = form.elements;
  if (q.value !== filters.query) q.value = filters.query;
  genre.value = filters.genre;
  sort.value = filters.sort;
  available.checked = filters.onlyAvailable;
}

export function render(state, view) {
  const { filters, visible, wishlistBooks, wishlist } = state;
  const wished = new Set(wishlist);

  syncForm(view.form, filters);

  view.count.textContent = String(visible.length);
  view.grid.replaceChildren(...visible.map((book) => createCard(book, {
    query: filters.query,
    inWishlist: wished.has(book.id),
  })));
  view.grid.hidden = visible.length === 0;
  view.empty.hidden = visible.length !== 0;

  view.wishlistCount.textContent = String(wishlistBooks.length);
  view.wishlistSummary.textContent = wishlistBooks.length === 0
    ? 'Список пуст. Нажмите «Хочу прочитать» на карточке книги.'
    : `В списке ${pluralBooks(wishlistBooks.length)}.`;
  view.wishlistList.replaceChildren(...wishlistBooks.map(createWishlistItem));
  view.wishlistList.hidden = wishlistBooks.length === 0;
  view.wishlistActions.hidden = wishlistBooks.length === 0;
}
