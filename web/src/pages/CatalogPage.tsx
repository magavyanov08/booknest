import { useCallback, useMemo, useState } from 'react';
import { BookDetailsDialog } from '../features/books/components/BookDetailsDialog';
import { FiltersPanel } from '../features/books/components/FiltersPanel';
import { SearchResults } from '../features/books/components/SearchResults';
import { useBooks } from '../features/books/hooks/useBooks';
import { INITIAL_QUERY, SEARCH_DELAY_MS } from '../features/books/lib';
import type { Book, BookQuery } from '../features/books/types';
import { useWishlist } from '../features/wishlist/store';
import { WishlistPanel } from '../features/wishlist/WishlistPanel';
import { useDebounce } from '../shared/hooks/useDebounce';
import { useOnline } from '../shared/hooks/useOnline';
import { readHashQuery, useHashSync } from './useHashSync';

export function CatalogPage() {
  const [query, setQuery] = useState<BookQuery>(() => readHashQuery() ?? INITIAL_QUERY);
  const [openedId, setOpenedId] = useState<number | null>(null);
  const online = useOnline();
  const wishlist = useWishlist();

  const debouncedQ = useDebounce(query.q, SEARCH_DELAY_MS);
  const requestQuery = useMemo(() => ({ ...query, q: debouncedQ }), [query, debouncedQ]);
  const books = useBooks(requestQuery);

  const apply = useCallback((next: BookQuery) => {
    setQuery(next);
  }, []);
  useHashSync(query, apply);

  const change = (patch: Partial<BookQuery>) => {
    setQuery((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  };

  const toggleWish = (book: Book) => {
    wishlist.toggle({ id: book.id, title: book.title, author: book.author.name });
  };

  const openLink = (id: number, text: string) => (
    <a
      href={`#book=${id}`}
      onClick={(event) => {
        event.preventDefault();
        setOpenedId(id);
      }}
    >
      {text}
    </a>
  );

  return (
    <main className="page__main catalog">
      <h1 className="catalog__title">Каталог книг</h1>
      <FiltersPanel
        query={query}
        onChange={change}
        onReset={() => {
          setQuery(INITIAL_QUERY);
        }}
      />
      <SearchResults
        {...books}
        online={online}
        isWished={wishlist.has}
        onToggleWish={toggleWish}
        renderTitle={(book) => openLink(book.id, book.title)}
        onPageChange={(page) => {
          change({ page });
        }}
        onRetry={books.reload}
        onReset={() => {
          setQuery(INITIAL_QUERY);
        }}
      />
      <WishlistPanel
        items={wishlist.items}
        onRemove={wishlist.remove}
        renderTitle={(item) => openLink(item.id, `${item.title} — ${item.author}`)}
      />
      {openedId !== null && (
        <BookDetailsDialog
          id={openedId}
          online={online}
          isWished={wishlist.has}
          onToggleWish={toggleWish}
          onClose={() => {
            setOpenedId(null);
          }}
        />
      )}
    </main>
  );
}
