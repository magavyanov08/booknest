import type { BookDetails } from '../types';
import { Badge } from './Badge';
import { Button } from './Button';
import { Cover } from './Cover';

interface BookDetailsViewProps {
  book: BookDetails;
  inWishlist: boolean;
  onToggleWish: () => void;
}

export function BookDetailsView({ book, inWishlist, onToggleWish }: BookDetailsViewProps) {
  return (
    <article className="book book--modal">
      <header className="book__header">
        <h2>{book.title}</h2>
        <p>{book.authors.length > 0 ? `Автор: ${book.authors.join(', ')}` : 'Автор не указан'}</p>
      </header>
      <Cover title={book.title} coverId={book.coverId} className="book__image" />
      <section className="book__section book__section--specs">
        <dl className="details">
          {book.year ? (
            <>
              <dt>Первая публикация</dt>
              <dd>{book.year}</dd>
            </>
          ) : null}
          <dt>Рейтинг</dt>
          <dd>
            {book.rating === null ? 'нет оценок' : <Badge value={book.rating.toFixed(1)} tone="muted" />}
            {book.rating === null ? null : ` (оценок: ${book.ratingCount})`}
          </dd>
          {book.ratingsFailed ? (
            <>
              <dt>Примечание</dt>
              <dd>Рейтинг временно недоступен</dd>
            </>
          ) : null}
        </dl>
        <p className="form__actions">
          <Button
            className={inWishlist ? 'card__wish--active' : ''}
            aria-pressed={inWishlist}
            onClick={onToggleWish}
          >
            {inWishlist ? 'В моём списке' : 'Хочу прочитать'}
          </Button>
          <a className="button button--ghost" href={`https://openlibrary.org/works/${book.id}`} rel="noopener" target="_blank">
            Открыть в Open Library
          </a>
        </p>
      </section>
      <section className="book__section book__section--about">
        <h3>О книге</h3>
        <p>{book.description || 'Описание в Open Library отсутствует.'}</p>
        {book.subjects.length > 0 ? (
          <ul className="tags">
            {book.subjects.map((subject) => (
              <li className="tags__item" key={subject}>
                {subject}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </article>
  );
}
