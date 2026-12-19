import { useCallback, useMemo, useState } from 'react';
import type { Book, Filters, WishItem } from './types';
import { INITIAL_FILTERS, SEARCH_DELAY_MS, sanitizeFilters } from './lib/books';
import { removeBook, sanitizeWishlist, toggleBook } from './lib/wishlist';
import { useBookSearch } from './hooks/useBookSearch';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { readHashFilters, useHashSync } from './hooks/useHashSync';
import { useOnline } from './hooks/useOnline';
import { useStoredState } from './hooks/useStoredState';
import { useTheme } from './hooks/useTheme';
import { BookDetailsDialog } from './components/BookDetailsDialog';
import { FiltersPanel } from './components/FiltersPanel';
import { SearchResults } from './components/SearchResults';
import { SiteHeader } from './components/SiteHeader';
import { WishlistPanel } from './components/WishlistPanel';

const sanitizeSavedFilters = (value: unknown) => sanitizeFilters(value);

export function App() {
  const [savedFilters, setSavedFilters] = useStoredState<Filters>('booknest:react:filters', sanitizeSavedFilters);
  const [filters, setFilters] = useState<Filters>(() => readHashFilters() ?? savedFilters);
  const [wishlist, setWishlist] = useStoredState<WishItem[]>('booknest:react:wishlist', sanitizeWishlist);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { theme, toggle: toggleTheme } = useTheme();
  const online = useOnline();

  const debouncedQuery = useDebouncedValue(filters.query, SEARCH_DELAY_MS);
  const requestFilters = useMemo<Filters>(() => ({ ...filters, query: debouncedQuery }), [filters, debouncedQuery]);
  const search = useBookSearch(requestFilters, attempt);

  const wishedIds = useMemo(() => new Set(wishlist.map((item) => item.id)), [wishlist]);

  const applyFilters = useCallback(
    (next: Filters) => {
      setFilters(next);
      setSavedFilters(next);
    },
    [setSavedFilters],
  );
  useHashSync(filters, applyFilters);

  const changeFilters = (patch: Partial<Filters>) => {
    applyFilters({ ...filters, ...patch, page: patch.page ?? 1 });
  };

  const toggleWish = (book: Book | WishItem) => {
    setWishlist((list) => toggleBook(list, book));
  };

  return (
    <div className="page">
      <SiteHeader wishlistCount={wishlist.length} theme={theme} onToggleTheme={toggleTheme} />
      <main className="page__main catalog">
        <h1 className="catalog__title">Каталог книг</h1>
        <FiltersPanel
          filters={filters}
          onChange={changeFilters}
          onReset={() => {
            applyFilters({ ...INITIAL_FILTERS });
          }}
        />
        <SearchResults
          state={search}
          page={filters.page}
          online={online}
          wishedIds={wishedIds}
          onToggleWish={toggleWish}
          onOpen={setOpenedId}
          onPageChange={(page) => {
            changeFilters({ page });
          }}
          onRetry={() => {
            setAttempt((value) => value + 1);
          }}
          onReset={() => {
            applyFilters({ ...INITIAL_FILTERS });
          }}
        />
        <WishlistPanel
          items={wishlist}
          onOpen={setOpenedId}
          onRemove={(id) => {
            setWishlist((list) => removeBook(list, id));
          }}
        />
      </main>
      <footer className="site-footer">
        <p>© 2026 BookNest. Учебный проект по дисциплине «Современные веб-технологии». Данные — Open Library.</p>
      </footer>
      {openedId !== null && (
        <BookDetailsDialog
          id={openedId}
          online={online}
          isWished={(id) => wishedIds.has(id)}
          onToggleWish={toggleWish}
          onClose={() => {
            setOpenedId(null);
          }}
        />
      )}
    </div>
  );
}
