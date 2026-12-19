import type { ReactNode } from 'react';
import type { ErrorInfo } from '../../../shared/api/client';
import { describeError } from '../../../shared/lib/errors';
import { pluralBooks } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Pagination } from '../../../shared/ui/Pagination';
import { Spinner } from '../../../shared/ui/Spinner';
import { totalPages } from '../lib';
import type { Book, Page } from '../types';
import { BookList } from './BookList';

interface SearchResultsProps {
  data: Page<Book> | null;
  isLoading: boolean;
  error: ErrorInfo | null;
  online: boolean;
  isWished: (id: number) => boolean;
  onToggleWish: (book: Book) => void;
  renderTitle: (book: Book) => ReactNode;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onReset: () => void;
}

export function SearchResults(props: SearchResultsProps) {
  const { data, isLoading, error, online, isWished, onToggleWish, renderTitle, onPageChange, onRetry, onReset } = props;
  const heading = isLoading ? 'Загрузка…' : data ? `Найдено: ${pluralBooks(data.total)}` : 'Результаты';

  return (
    <section className="catalog__results" aria-labelledby="results-title" aria-busy={isLoading}>
      <h2 className="catalog__count" id="results-title" aria-live="polite">
        {heading}
      </h2>

      {isLoading && <Spinner label="Загружаем книги…" />}

      {error && <ErrorBox message={describeError(error, online)} action={<Button onClick={onRetry}>Повторить</Button>} />}

      {data && data.items.length === 0 && data.total > 0 && (
        <EmptyState
          title="На этой странице книг нет"
          text={`По запросу найдено ${pluralBooks(data.total)}, но страница ${data.page} пуста.`}
          action={
            <Button
              onClick={() => {
                onPageChange(1);
              }}
            >
              К первой странице
            </Button>
          }
        />
      )}

      {data && data.total === 0 && (
        <EmptyState
          title="Ничего не найдено"
          text="Попробуйте изменить запрос, выбрать другой жанр или сбросить фильтры."
          action={<Button onClick={onReset}>Сбросить фильтры</Button>}
        />
      )}

      {data && data.items.length > 0 && (
        <div className="state">
          <BookList books={data.items} isWished={isWished} onToggleWish={onToggleWish} renderTitle={renderTitle} />
          <Pagination page={data.page} totalPages={totalPages(data.total, data.size)} onChange={onPageChange} />
        </div>
      )}
    </section>
  );
}
