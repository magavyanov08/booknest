import { coverUrl } from '../api/client.js';
import { describeError, MIN_QUERY_LENGTH, totalPages } from '../lib/books.js';

const pluralRules = new Intl.PluralRules('ru');
const BOOK_FORMS = { one: 'книга', few: 'книги', many: 'книг', other: 'книги' };
const numberFormat = new Intl.NumberFormat('ru-RU');

function pluralBooks(count) {
  return `${numberFormat.format(count)} ${BOOK_FORMS[pluralRules.select(count)]}`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function detailsHref(id) {
  return `details.html?id=${encodeURIComponent(id)}`;
}

export function createCover(book, className = 'card__cover') {
  const figure = element('figure', className);
  if (book.coverId) {
    const img = element('img');
    img.src = coverUrl(book.coverId, 'M');
    img.alt = '';
    img.width = 180;
    img.height = 270;
    img.loading = 'lazy';
    img.decoding = 'async';
    figure.append(img);
  } else {
    figure.classList.add(`${className}--empty`);
    figure.append(element('span', 'card__cover-title', book.title));
  }
  figure.setAttribute('aria-hidden', 'true');
  return figure;
}

function createCard(book, inWishlist) {
  const item = element('li');
  const card = element('article', 'card');

  const title = element('h3', 'card__title');
  const link = element('a', '', book.title);
  link.href = detailsHref(book.id);
  title.append(link);

  const meta = element('p', 'card__meta', book.year ? `${book.author}, ${book.year}` : book.author);

  const details = element('dl', 'card__details');
  const rows = [
    ['Рейтинг', book.rating === null ? 'нет оценок' : book.rating.toFixed(1)],
    ['Изданий', book.editions === null ? '—' : numberFormat.format(book.editions)],
  ];
  for (const [term, value] of rows) {
    details.append(element('dt', '', term), element('dd', '', value));
  }

  const actions = element('p', 'card__actions');
  const button = element('button', `button card__wish${inWishlist ? ' card__wish--active' : ''}`, inWishlist ? 'В моём списке' : 'Хочу прочитать');
  button.type = 'button';
  button.dataset.action = 'toggle-wish';
  button.dataset.id = book.id;
  button.setAttribute('aria-pressed', String(inWishlist));
  button.setAttribute('aria-label', `${inWishlist ? 'Убрать из списка' : 'Добавить в список'}: ${book.title}`);
  actions.append(button);

  card.append(createCover(book), title, meta, details, actions);
  item.append(card);
  return item;
}

function createWishlistItem(book) {
  const item = element('li', 'wishlist__item');
  const link = element('a', 'wishlist__title', `${book.title} — ${book.author}`);
  link.href = detailsHref(book.id);
  const remove = element('button', 'button button--ghost wishlist__remove', 'Удалить');
  remove.type = 'button';
  remove.dataset.action = 'remove-wish';
  remove.dataset.id = book.id;
  remove.setAttribute('aria-label', `Удалить из списка: ${book.title}`);
  item.append(link, remove);
  return item;
}

function syncForm(form, filters) {
  const { q, genre, sort } = form.elements;
  if (q.value !== filters.query && document.activeElement !== q) q.value = filters.query;
  genre.value = filters.genre;
  sort.value = filters.sort;
}

function showOnly(panels, status) {
  for (const [name, panel] of Object.entries(panels)) {
    panel.hidden = name !== status;
  }
}

export function render(state, view) {
  const { filters, status, books, total, error, wishlist, emptyReason, online } = state;
  const wished = new Set(wishlist.map((item) => item.id));

  syncForm(view.form, filters);
  showOnly(view.panels, status);
  view.results.setAttribute('aria-busy', String(status === 'loading'));

  if (status === 'success') {
    const pages = totalPages(total);
    view.count.textContent = `Найдено: ${pluralBooks(total)}`;
    view.grid.replaceChildren(...books.map((book) => createCard(book, wished.has(book.id))));
    view.pageInfo.textContent = `Страница ${filters.page} из ${numberFormat.format(pages)}`;
    view.prev.disabled = filters.page <= 1;
    view.next.disabled = filters.page >= pages;
  } else {
    view.count.textContent = status === 'loading' ? 'Загрузка…' : 'Результаты';
  }

  if (status === 'empty') {
    const tooShort = emptyReason === 'short';
    view.emptyTitle.textContent = tooShort ? 'Введите запрос' : 'Ничего не найдено';
    view.emptyText.textContent = tooShort
      ? `Введите не менее ${MIN_QUERY_LENGTH} символов названия или имени автора.`
      : 'Попробуйте изменить запрос, выбрать другой жанр или сбросить фильтры.';
  }

  if (status === 'error') {
    const message = describeError(error, online);
    view.errorTitle.textContent = message.title;
    view.errorText.textContent = message.text;
  }

  view.wishlistCount.textContent = String(wishlist.length);
  view.wishlistSummary.textContent = wishlist.length === 0
    ? 'Список пуст. Нажмите «Хочу прочитать» на карточке книги.'
    : `В списке ${pluralBooks(wishlist.length)}.`;
  view.wishlistList.replaceChildren(...wishlist.map(createWishlistItem));
  view.wishlistList.hidden = wishlist.length === 0;
  view.wishlistActions.hidden = wishlist.length === 0;
}
