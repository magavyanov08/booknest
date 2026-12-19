import type { ReactNode } from 'react';
import { pluralBooks } from '../../shared/lib/format';
import { Badge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import type { WishItem } from './store';

interface WishlistPanelProps {
  items: readonly WishItem[];
  onRemove: (id: number) => void;
  renderTitle: (item: WishItem) => ReactNode;
  headingLevel?: 'h1' | 'h2';
}

export function WishlistPanel({ items, onRemove, renderTitle, headingLevel = 'h2' }: WishlistPanelProps) {
  const Heading = headingLevel;
  return (
    <section className="catalog__wishlist wishlist" id="my-list" aria-labelledby="wishlist-title">
      <Heading className="wishlist__title-heading" id="wishlist-title">
        Мой список <Badge value={items.length} tone="muted" label={`В списке ${pluralBooks(items.length)}`} />
      </Heading>
      {items.length === 0 ? (
        <EmptyState title="Список пуст" text="Нажмите «Хочу прочитать» на карточке книги." />
      ) : (
        <ul className="wishlist__list">
          {items.map((item) => (
            <li className="wishlist__item" key={item.id}>
              {renderTitle(item)}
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
