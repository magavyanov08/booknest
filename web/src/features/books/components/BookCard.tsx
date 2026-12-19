import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';
import { Cover } from '../../../shared/ui/Cover';
import { genreLabel } from '../lib';
import type { Book } from '../types';

interface BookCardProps {
  book: Book;
  inWishlist: boolean;
  onToggleWish: (book: Book) => void;
}

export const BookCard = memo(function BookCard({ book, inWishlist, onToggleWish }: BookCardProps) {
  const available = book.copies_available > 0;
  return (
    <article className="card">
      <Cover title={book.title} className="card__cover" />
      <h3 className="card__title">
        <Link to={`/books/${book.id}`}>{book.title}</Link>
      </h3>
      <p className="card__meta">
        {book.author.name}, {book.year}
      </p>
      <dl className="card__details">
        <dt>Жанр</dt>
        <dd>{genreLabel(book.genre)}</dd>
        <dt>Рейтинг</dt>
        <dd>{book.rating === null ? 'нет оценок' : <Badge value={book.rating.toFixed(1)} tone="muted" />}</dd>
        <dt>Наличие</dt>
        <dd>
          <Badge value={available ? `в наличии: ${book.copies_available}` : 'выдана'} tone={available ? 'ok' : 'busy'} />
        </dd>
      </dl>
      <p className="card__actions">
        <Button
          className={inWishlist ? 'card__wish card__wish--active' : 'card__wish'}
          aria-pressed={inWishlist}
          aria-label={`${inWishlist ? 'В моём списке' : 'Хочу прочитать'}: ${book.title}`}
          onClick={() => {
            onToggleWish(book);
          }}
        >
          {inWishlist ? 'В моём списке' : 'Хочу прочитать'}
        </Button>
      </p>
    </article>
  );
});
