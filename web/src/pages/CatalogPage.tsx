import { useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiltersPanel } from '../features/books/components/FiltersPanel';
import { SearchResults } from '../features/books/components/SearchResults';
import { useBooks } from '../features/books/hooks/useBooks';
import { INITIAL_QUERY, paramsToQuery, queryToParams, SEARCH_DELAY_MS } from '../features/books/lib';
import type { Book, BookQuery } from '../features/books/types';
import { toggleWish, useWishlist } from '../features/wishlist/store';
import { useDebounce } from '../shared/hooks/useDebounce';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => paramsToQuery(searchParams), [searchParams]);
  const online = useOnlineStatus();
  const wishlist = useWishlist();

  const debouncedQ = useDebounce(query.q, SEARCH_DELAY_MS);
  const requestQuery = useMemo(() => ({ ...query, q: debouncedQ }), [query, debouncedQ]);
  const books = useBooks(requestQuery);

  const navigateTo = (next: BookQuery, replace: boolean) => {
    setSearchParams(queryToParams(next), { replace });
  };

  const change = (patch: Partial<BookQuery>) => {
    navigateTo({ ...query, ...patch, page: patch.page ?? 1 }, 'q' in patch);
  };

  const reset = () => {
    navigateTo(INITIAL_QUERY, false);
  };

  const onToggleWish = useCallback((book: Book) => {
    toggleWish({ id: book.id, title: book.title, author: book.author.name });
  }, []);

  return (
    <main className="page__main catalog" id="content">
      <title>Каталог — BookNest</title>
      <div className="catalog__head">
        <h1 className="catalog__title">Каталог книг</h1>
        <Link className="button" to="/books/new">
          Добавить книгу
        </Link>
      </div>
      <FiltersPanel query={query} onChange={change} onReset={reset} />
      <SearchResults
        {...books}
        online={online}
        isWished={wishlist.has}
        onToggleWish={onToggleWish}
        onPageChange={(page) => {
          change({ page });
        }}
        onRetry={books.reload}
        onReset={reset}
      />
    </main>
  );
}
