import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBookOptions } from '../features/books/hooks/useBookOptions';
import { parseBookId } from '../features/books/lib';
import { createLoan } from '../features/loans/api';
import { useReaders } from '../features/loans/hooks';
import { LoanForm } from '../features/loans/LoanForm';
import { localDate, toLoanInput, type LoanValues } from '../features/loans/schema';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Breadcrumbs } from '../shared/ui/Breadcrumbs';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';

export function LoanFormPage() {
  const [searchParams] = useSearchParams();
  const bookId = parseBookId(searchParams.get('book') ?? undefined);
  const books = useBookOptions();
  const readers = useReaders();
  const navigate = useNavigate();
  const online = useOnlineStatus();
  const loadError = books.error ?? readers.error;

  const submit = async (values: LoanValues) => {
    const loan = await createLoan(toLoanInput(values));
    void navigate(`/loans/${loan.id}`);
  };

  return (
    <main className="page__main" id="content">
      <title>Оформление выдачи — BookNest</title>
      <Breadcrumbs items={[{ label: 'Выдачи', to: '/loans' }, { label: 'Оформление выдачи' }]} />
      <h1>Оформление выдачи</h1>
      {books.isLoading || readers.isLoading ? <Spinner label="Загружаем книги и читателей…" /> : null}
      {loadError ? (
        <ErrorBox
          message={describeError(loadError, online)}
          action={
            <Button
              onClick={() => {
                books.reload();
                readers.reload();
              }}
            >
              Повторить
            </Button>
          }
        />
      ) : null}
      {books.data && readers.data ? (
        <LoanForm
          books={books.data}
          readers={readers.data}
          defaultValues={{ issuedAt: localDate(), dueDate: localDate(14), ...(bookId ? { bookId } : {}) }}
          onSubmit={submit}
        />
      ) : null}
    </main>
  );
}
