import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBookOptions } from '../features/books/hooks/useBookOptions';
import { parseBookId } from '../features/books/lib';
import { createLoan } from '../features/loans/api';
import { LoanForm } from '../features/loans/LoanForm';
import { toLoanInput, type LoanValues } from '../features/loans/schema';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Breadcrumbs } from '../shared/ui/Breadcrumbs';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';

const today = () => new Date().toLocaleDateString('sv-SE');

export function LoanFormPage() {
  const [searchParams] = useSearchParams();
  const bookId = parseBookId(searchParams.get('book') ?? undefined);
  const books = useBookOptions();
  const navigate = useNavigate();
  const online = useOnlineStatus();

  const submit = async (values: LoanValues) => {
    const loan = await createLoan(toLoanInput(values));
    void navigate(`/loans/${loan.id}`);
  };

  return (
    <main className="page__main" id="content">
      <title>Оформление выдачи — BookNest</title>
      <Breadcrumbs items={[{ label: 'Каталог', to: '/books' }, { label: 'Оформление выдачи' }]} />
      <h1>Оформление выдачи</h1>
      {books.isLoading ? <Spinner label="Загружаем список книг…" /> : null}
      {books.error ? (
        <ErrorBox message={describeError(books.error, online)} action={<Button onClick={books.reload}>Повторить</Button>} />
      ) : null}
      {books.data ? (
        <LoanForm
          books={books.data}
          defaultValues={{ readerName: '', readerEmail: '', issuedAt: today(), dueDate: '', ...(bookId ? { bookId } : {}) }}
          onSubmit={submit}
        />
      ) : null}
    </main>
  );
}
