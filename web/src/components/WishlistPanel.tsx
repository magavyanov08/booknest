import type { WishItem } from '../types';
import { pluralBooks } from '../lib/format';
import { Badge } from './Badge';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

interface WishlistPanelProps {
  items: readonly WishItem[];
  onRemove: (id: string) => void;
  onOpen: (id: string) => void;
}

export function WishlistPanel({ items, onRemove, onOpen }: WishlistPanelProps) {
  return (
    <section className="catalog__wishlist wishlist" id="my-list" aria-labelledby="wishlist-title">
      <h2 className="wishlist__title-heading" id="wishlist-title">
        Мой список <Badge value={items.length} tone="muted" label={`В списке ${pluralBooks(items.length)}`} />
      </h2>
      {items.length === 0 ? (
        <EmptyState title="Список пуст" text="Нажмите «Хочу прочитать» на карточке книги." />
      ) : (
        <ul className="wishlist__list">
          {items.map((item) => (
            <li className="wishlist__item" key={item.id}>
              <a
                className="wishlist__title"
                href={`#book=${item.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  onOpen(item.id);
                }}
              >
                {item.title} — {item.author}
              </a>
              <Button
                variant="ghost"
                className="wishlist__remove"
                aria-label={`Удалить из списка: ${item.title}`}
                onClick={() => {
                  onRemove(item.id);
                }}
              >
                Удалить
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
