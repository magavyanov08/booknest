import type { WishItem } from '../types';
import { isValidWorkId } from './books';

interface WishSource {
  id: string;
  title: string;
  author: string;
  year?: number | null;
  coverId?: number | null;
}

export function toWishItem(book: WishSource): WishItem {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    year: book.year ?? null,
    coverId: book.coverId ?? null,
  };
}

export function toggleBook(list: readonly WishItem[], book: WishSource): WishItem[] {
  return list.some((item) => item.id === book.id)
    ? list.filter((item) => item.id !== book.id)
    : [...list, toWishItem(book)];
}

export function removeBook(list: readonly WishItem[], id: string): WishItem[] {
  return list.filter((item) => item.id !== id);
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export function sanitizeWishlist(value: unknown): WishItem[] {
  if (!Array.isArray(value)) return [];
  const items: unknown[] = value;
  const seen = new Set<string>();
  const result: WishItem[] = [];
  for (const item of items) {
    if (!isObject(item)) continue;
    const { id, title, author, year, coverId } = item;
    if (typeof id !== 'string' || !isValidWorkId(id) || seen.has(id)) continue;
    if (typeof title !== 'string' || typeof author !== 'string') continue;
    seen.add(id);
    result.push({
      id,
      title,
      author,
      year: typeof year === 'number' ? year : null,
      coverId: typeof coverId === 'number' ? coverId : null,
    });
  }
  return result;
}
