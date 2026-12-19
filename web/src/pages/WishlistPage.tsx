import { Link, useSearchParams } from 'react-router-dom';
import { filterWishlist, useWishlist } from '../features/wishlist/store';
import { WishlistPanel } from '../features/wishlist/WishlistPanel';

export function WishlistPage() {
  const wishlist = useWishlist();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const items = filterWishlist(wishlist.items, q);

  return (
    <main className="page__main" id="content">
      <title>Мои книги — BookNest</title>
      <form
        className="filters__form my-books__filter"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <p className="field">
          <label htmlFor="my-q">Поиск в моих книгах</label>
          <input
            type="search"
            id="my-q"
            maxLength={100}
            autoComplete="off"
            aria-describedby="my-q-hint"
            value={q}
            onChange={(event) => {
              const value = event.target.value;
              setSearchParams(value ? { q: value } : {}, { replace: true });
            }}
          />
          <small className="field__hint" id="my-q-hint" aria-live="polite">
            {q ? `Показано ${items.length} из ${wishlist.items.length}` : 'Название или автор'}
          </small>
        </p>
      </form>
      <WishlistPanel
        headingLevel="h1"
        title="Мои книги"
        items={items}
        emptyText={q ? 'По этому запросу в вашем списке ничего нет.' : 'Нажмите «Хочу прочитать» на карточке книги.'}
        onRemove={wishlist.remove}
        renderTitle={(item) => (
          <Link className="wishlist__title" to={`/books/${item.id}`}>
            {item.title} — {item.author}
          </Link>
        )}
      />
    </main>
  );
}
