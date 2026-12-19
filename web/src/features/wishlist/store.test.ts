import { describe, expect, it } from 'vitest';
import { filterWishlist, removeItem, sanitizeWishlist, toggleItem } from './store';

const dune = { id: 10, title: 'Дюна', author: 'Фрэнк Герберт' };

describe('wishlist', () => {
  it('добавляет и убирает книгу без мутации', () => {
    const list = [dune];
    const added = toggleItem([], dune);
    expect(added).toEqual([dune]);
    expect(toggleItem(list, dune)).toEqual([]);
    expect(list).toEqual([dune]);
    expect(removeItem(list, 10)).toEqual([]);
  });

  it('отбрасывает мусор и дубли из хранилища', () => {
    expect(sanitizeWishlist([dune, dune, { id: 'x' }, null, { id: 2, title: 'Идиот' }])).toEqual([dune]);
    expect(sanitizeWishlist('oops')).toEqual([]);
  });

  it('фильтрует по названию и автору без учёта регистра', () => {
    const list = [dune, { id: 3, title: 'Идиот', author: 'Фёдор Достоевский' }];
    expect(filterWishlist(list, 'герберт')).toEqual([dune]);
    expect(filterWishlist(list, '  ')).toBe(list);
  });
});
