import { isValidWorkId } from './books.js';

export function toWishItem(book) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    year: book.year ?? null,
    coverId: book.coverId ?? null,
  };
}

export function hasBook(list, id) {
  return list.some((item) => item.id === id);
}

export function toggleBook(list, book) {
  return hasBook(list, book.id)
    ? list.filter((item) => item.id !== book.id)
    : [...list, toWishItem(book)];
}

export function removeBook(list, id) {
  return list.filter((item) => item.id !== id);
}

export function sanitizeWishlist(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    if (!isValidWorkId(item.id) || seen.has(item.id)) continue;
    if (typeof item.title !== 'string' || typeof item.author !== 'string') continue;
    seen.add(item.id);
    result.push(toWishItem(item));
  }
  return result;
}
