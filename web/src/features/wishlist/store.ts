import { useSyncExternalStore } from 'react';

export interface WishItem {
  id: number;
  title: string;
  author: string;
}

const KEY = 'booknest:wishlist:v2';
const listeners = new Set<() => void>();

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function sanitizeWishlist(value: unknown): WishItem[] {
  if (!Array.isArray(value)) return [];
  const items: unknown[] = value;
  const seen = new Set<number>();
  return items.flatMap((item) => {
    if (!isRecord(item)) return [];
    const { id, title, author } = item;
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || seen.has(id)) return [];
    if (typeof title !== 'string' || typeof author !== 'string') return [];
    seen.add(id);
    return [{ id, title, author }];
  });
}

function read(): WishItem[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    return sanitizeWishlist(raw === null ? [] : JSON.parse(raw));
  } catch {
    return [];
  }
}

let snapshot: WishItem[] = read();

function write(next: WishItem[]) {
  snapshot = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    snapshot = next;
  }
  for (const listener of listeners) listener();
}

export function toggleItem(list: readonly WishItem[], item: WishItem): WishItem[] {
  return list.some((entry) => entry.id === item.id) ? list.filter((entry) => entry.id !== item.id) : [...list, item];
}

export function removeItem(list: readonly WishItem[], id: number): WishItem[] {
  return list.filter((entry) => entry.id !== id);
}

export function filterWishlist(list: readonly WishItem[], query: string): readonly WishItem[] {
  const needle = query.trim().toLocaleLowerCase('ru');
  if (!needle) return list;
  return list.filter((item) => `${item.title} ${item.author}`.toLocaleLowerCase('ru').includes(needle));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      snapshot = read();
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function toggleWish(item: WishItem) {
  write(toggleItem(snapshot, item));
}

export function removeWish(id: number) {
  write(removeItem(snapshot, id));
}

export function useWishlist() {
  const items = useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
  return {
    items,
    has: (id: number) => items.some((item) => item.id === id),
    toggle: toggleWish,
    remove: removeWish,
  };
}
