import type { ReactNode } from 'react';
import { Badge } from '../../../shared/ui/Badge';
import { Cover } from '../../../shared/ui/Cover';
import { formatNumber } from '../../../shared/lib/format';
import { genreLabel } from '../lib';
import type { Book } from '../types';

interface BookDetailsViewProps {
  book: Book;
  variant?: 'page' | 'modal';
  actions?: ReactNode;
}

export function BookDetailsView({ book, variant = 'modal', actions }: BookDetailsViewProps) {
  const Heading = variant === 'page' ? 'h1' : 'h2';
  const SubHeading = variant === 'page' ? 'h2' : 'h3';
  const available = book.copies_available > 0;
  return (
    <article className={variant === 'modal' ? 'book book--modal' : 'book'}>
      <header className="book__header">
        <Heading>{book.title}</Heading>
        <p>Автор: {book.author.name}</p>
      </header>
      <Cover title={book.title} className="book__image" />
      <section className="book__section book__section--specs" aria-label="Характеристики">
        <dl className="details">
          <dt>Жанр</dt>
          <dd>{genreLabel(book.genre)}</dd>
          <dt>Год издания</dt>
          <dd>{book.year}</dd>
          <dt>Страниц</dt>
          <dd>{formatNumber(book.pages)}</dd>
          <dt>ISBN</dt>
          <dd>{book.isbn}</dd>
          <dt>Рейтинг</dt>
          <dd>{book.rating === null ? 'нет оценок' : <Badge value={book.rating.toFixed(1)} tone="muted" />}</dd>
          <dt>Экземпляры</dt>
          <dd>
            <Badge
              value={available ? `${book.copies_available} из ${book.copies_total} доступно` : 'все выданы'}
              tone={available ? 'ok' : 'busy'}
            />
          </dd>
        </dl>
        {actions ? <div className="form__actions">{actions}</div> : null}
      </section>
      <section className="book__section book__section--about">
        <SubHeading>О книге</SubHeading>
        <p>{book.description || 'Описание пока не добавлено.'}</p>
      </section>
    </article>
  );
}
