import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../features/auth/useAuth';
import { returnLoan } from '../features/loans/api';
import { useLoans } from '../features/loans/hooks';
import { LoanList } from '../features/loans/LoanList';
import { localDate } from '../features/loans/schema';
import type { Loan } from '../features/loans/types';
import { errorText } from '../shared/api/errors';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Button } from '../shared/ui/Button';
import { EmptyState } from '../shared/ui/EmptyState';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Pagination } from '../shared/ui/Pagination';
import { Spinner } from '../shared/ui/Spinner';

const FILTERS = [
  { value: 'true', label: 'На руках' },
  { value: 'false', label: 'Возвращённые' },
  { value: '', label: 'Все' },
] as const;

export function LoansPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawActive = searchParams.get('active') ?? 'true';
  const active = rawActive === '' ? null : rawActive === 'true';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [version, setVersion] = useState(0);
  const [returningId, setReturningId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const loans = useLoans(active, page, version);
  const online = useOnlineStatus();
  const librarian = user?.role === 'librarian';

  const onReturn = (loan: Loan) => {
    setReturningId(loan.id);
    setActionError(null);
    returnLoan(loan.id)
      .then(() => {
        setVersion((value) => value + 1);
      })
      .catch((error: unknown) => {
        setActionError(errorText(error) ?? 'Не удалось отметить возврат.');
      })
      .finally(() => {
        setReturningId(null);
      });
  };

  return (
    <main className="page__main" id="content">
      <title>{librarian ? 'Выдачи — BookNest' : 'Мои выдачи — BookNest'}</title>
      <div className="catalog__head">
        <h1>{librarian ? 'Выдачи' : 'Мои выдачи'}</h1>
        {librarian ? (
          <Link className="button" to="/loans/new">
            Оформить выдачу
          </Link>
        ) : null}
      </div>
      <nav className="loan-filter" aria-label="Фильтр выдач">
        {FILTERS.map((filter) => (
          <Link
            key={filter.label}
            className={filter.value === rawActive ? 'button' : 'button button--ghost'}
            aria-current={filter.value === rawActive ? 'page' : undefined}
            to={`/loans?active=${filter.value}`}
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      {actionError ? (
        <p className="form__error" role="alert">
          {actionError}
        </p>
      ) : null}
      {loans.isLoading ? <Spinner label="Загружаем выдачи…" /> : null}
      {loans.error ? (
        <ErrorBox message={describeError(loans.error, online)} action={<Button onClick={loans.reload}>Повторить</Button>} />
      ) : null}
      {loans.data && loans.data.items.length === 0 ? (
        <EmptyState
          title="Выдач нет"
          text={librarian ? 'По этому фильтру выдач нет.' : 'Возьмите книгу на её странице в каталоге.'}
          action={<Link to="/books">Перейти в каталог</Link>}
        />
      ) : null}
      {loans.data && loans.data.items.length > 0 ? (
        <>
          <LoanList
            loans={loans.data.items}
            today={localDate()}
            showReader={librarian}
            returningId={returningId}
            onReturn={onReturn}
          />
          <Pagination
            page={loans.data.page}
            totalPages={Math.max(1, Math.ceil(loans.data.total / loans.data.size))}
            onChange={(next) => {
              setSearchParams({ active: rawActive, page: String(next) });
            }}
          />
        </>
      ) : null}
    </main>
  );
}
