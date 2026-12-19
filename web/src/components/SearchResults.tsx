import type { Book, SearchState } from '../types';
import { describeError, MIN_QUERY_LENGTH, totalPages } from '../lib/books';
import { pluralBooks } from '../lib/format';
import { BookList } from './BookList';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { ErrorBox } from './ErrorBox';
import { Pagination } from './Pagination';
import { Spinner } from './Spinner';

interface SearchResultsProps {
  state: SearchState;
  page: number;
  online: boolean;
  wishedIds: ReadonlySet<string>;
  onToggleWish: (book: Book) => void;
  onOpen: (id: string) => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onReset: () => void;
}

function heading(state: SearchState): string {
  if (state.status === 'success') return `Найдено: ${pluralBooks(state.total)}`;
  if (state.status === 'loading') return 'Загрузка…';
  return 'Результаты';
}

export function SearchResults(props: SearchResultsProps) {
  const { state, page, online, wishedIds, onToggleWish, onOpen, onPageChange, onRetry, onReset } = props;

  return (
    <section className="catalog__results" aria-labelledby="results-title" aria-busy={state.status === 'loading'}>
      <h2 className="catalog__count" id="results-title" aria-live="polite">
        {heading(state)}
      </h2>

      {state.status === 'loading' && <Spinner label="Загружаем книги из Open Library…" />}

      {state.status === 'success' && (
        <div className="state">
          <BookList books={state.books} wishedIds={wishedIds} onToggleWish={onToggleWish} onOpen={onOpen} />
          <Pagination page={page} pages={totalPages(state.total)} onChange={onPageChange} />
        </div>
      )}

      {state.status === 'empty' && (
        <EmptyState
          title={state.reason === 'short' ? 'Введите запрос' : 'Ничего не найдено'}
          text={
            state.reason === 'short'
              ? `Введите не менее ${MIN_QUERY_LENGTH} символов названия или имени автора.`
              : 'Попробуйте изменить запрос, выбрать другой жанр или сбросить фильтры.'
          }
          action={<Button onClick={onReset}>Сбросить фильтры</Button>}
        />
      )}

      {state.status === 'error' && (
        <ErrorBox message={describeError(state.error, online)} action={<Button onClick={onRetry}>Повторить</Button>} />
      )}
    </section>
  );
}
