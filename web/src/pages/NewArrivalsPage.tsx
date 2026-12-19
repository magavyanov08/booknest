import { Link, useSearchParams } from 'react-router-dom';
import { BookList } from '../features/books/components/BookList';
import { usePaginatedBooks } from '../features/books/hooks/usePaginatedBooks';
import { GENRES, isGenre } from '../features/books/lib';
import type { Book } from '../features/books/types';
import { useWishlist } from '../features/wishlist/store';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { pluralBooks } from '../shared/lib/format';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';

export function NewArrivalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('genre');
  const genre = isGenre(raw) ? raw : '';
  const feed = usePaginatedBooks({ genre, sort: '-year' });
  const wishlist = useWishlist();
  const online = useOnlineStatus();

  const toggleWish = (book: Book) => {
    wishlist.toggle({ id: book.id, title: book.title, author: book.author.name });
  };

  return (
    <main className="page__main" id="content">
      <title>Новинки — BookNest</title>
      <h1>Новинки</h1>
      <p className="field my-books__filter">
        <label htmlFor="feed-genre">Жанр</label>
        <select
          id="feed-genre"
          value={genre}
          onChange={(event) => {
            const value = event.target.value;
            setSearchParams(value ? { genre: value } : {});
          }}
        >
          <option value="">Все жанры</option>
          {GENRES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </p>
      <p className="catalog__count" aria-live="polite">
        {feed.total > 0 ? `Показано ${feed.items.length} из ${pluralBooks(feed.total)}` : null}
      </p>
      <BookList
        books={feed.items}
        isWished={wishlist.has}
        onToggleWish={toggleWish}
        renderTitle={(book) => <Link to={`/books/${book.id}`}>{book.title}</Link>}
      />
      {feed.error ? (
        <ErrorBox message={describeError(feed.error, online)} action={<Button onClick={feed.reload}>Повторить</Button>} />
      ) : null}
      {feed.isLoading ? <Spinner label="Загружаем книги…" /> : null}
      <p className="form__actions form__actions--center">
        {feed.hasMore ? (
          <Button onClick={feed.loadMore} disabled={feed.isLoading}>
            Показать ещё
          </Button>
        ) : (
          <span>Это все книги в подборке.</span>
        )}
      </p>
    </main>
  );
}
