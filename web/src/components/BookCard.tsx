import type { Book } from '../types';
import { formatNumber } from '../lib/format';
import { Badge } from './Badge';
import { Button } from './Button';
import { Cover } from './Cover';

interface BookCardProps {
  book: Book;
  inWishlist: boolean;
  onToggleWish: (book: Book) => void;
  onOpen: (id: string) => void;
}

export function BookCard({ book, inWishlist, onToggleWish, onOpen }: BookCardProps) {
  return (
    <article className="card">
      <Cover title={book.title} coverId={book.coverId} className="card__cover" />
      <h3 className="card__title">
        <a
          href={`#book=${book.id}`}
          onClick={(event) => {
            event.preventDefault();
            onOpen(book.id);
          }}
        >
          {book.title}
        </a>
      </h3>
      <p className="card__meta">{book.year ? `${book.author}, ${book.year}` : book.author}</p>
      <dl className="card__details">
        <dt>Рейтинг</dt>
        <dd>{book.rating === null ? 'нет оценок' : <Badge value={book.rating.toFixed(1)} tone="muted" />}</dd>
        <dt>Изданий</dt>
        <dd>{book.editions === null ? '—' : formatNumber(book.editions)}</dd>
      </dl>
      <p className="card__actions">
        <Button
          className={inWishlist ? 'card__wish card__wish--active' : 'card__wish'}
          aria-pressed={inWishlist}
          aria-label={`${inWishlist ? 'Убрать из списка' : 'Добавить в список'}: ${book.title}`}
          onClick={() => {
            onToggleWish(book);
          }}
        >
          {inWishlist ? 'В моём списке' : 'Хочу прочитать'}
        </Button>
      </p>
    </article>
  );
}
