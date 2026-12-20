import { Link, useParams } from 'react-router-dom';
import { BookDetailsView } from '../features/books/components/BookDetailsView';
import { useBook } from '../features/books/hooks/useBook';
import { parseBookId } from '../features/books/lib';
import { useAuth } from '../features/auth/useAuth';
import { useWishlist } from '../features/wishlist/store';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Breadcrumbs } from '../shared/ui/Breadcrumbs';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';
import { NotFoundPage } from './NotFoundPage';

export function BookPage() {
  const id = parseBookId(useParams().bookId);
  const { data: book, isLoading, error, reload } = useBook(id);
  const { user } = useAuth();
  const wishlist = useWishlist();
  const online = useOnlineStatus();

  if (id === null || error?.status === 404) {
    return <NotFoundPage title="Книга не найдена" text="Такой книги нет в каталоге — возможно, её удалили." />;
  }

  return (
    <main className="page__main" id="content">
      <title>{book ? `${book.title} — BookNest` : 'Книга — BookNest'}</title>
      <Breadcrumbs items={[{ label: 'Каталог', to: '/books' }, { label: book?.title ?? 'Книга' }]} />
      {isLoading && <Spinner label="Загружаем книгу…" />}
      {error && <ErrorBox message={describeError(error, online)} action={<Button onClick={reload}>Повторить</Button>} />}
      {book && (
        <BookDetailsView
          book={book}
          variant="page"
          actions={
            <>
              <Button
                aria-pressed={wishlist.has(book.id)}
                onClick={() => {
                  wishlist.toggle({ id: book.id, title: book.title, author: book.author.name });
                }}
              >
                {wishlist.has(book.id) ? 'В моём списке' : 'Хочу прочитать'}
              </Button>
              {user ? (
                <>
                  <Link className="button button--ghost" to={`/loans/new?book=${book.id}`}>
                    Оформить выдачу
                  </Link>
                  <Link className="button button--ghost" to={`/books/${book.id}/edit`}>
                    Редактировать
                  </Link>
                </>
              ) : null}
            </>
          }
        />
      )}
    </main>
  );
}
