import { Link, useParams } from 'react-router-dom';
import { parseBookId } from '../features/books/lib';
import { useLoan } from '../features/loans/useLoan';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Breadcrumbs } from '../shared/ui/Breadcrumbs';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';
import { NotFoundPage } from './NotFoundPage';

const formatDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('ru-RU', { dateStyle: 'long' });

export function LoanPage() {
  const id = parseBookId(useParams().loanId);
  const { data: loan, isLoading, error, reload } = useLoan(id);
  const online = useOnlineStatus();

  if (id === null || error?.status === 404) return <NotFoundPage title="Выдача не найдена" text="Такой записи о выдаче нет." />;

  return (
    <main className="page__main" id="content">
      <title>{`Выдача №${id} — BookNest`}</title>
      <Breadcrumbs items={[{ label: 'Каталог', to: '/books' }, { label: `Выдача №${id}` }]} />
      <h1>Выдача №{id}</h1>
      {isLoading ? <Spinner label="Загружаем выдачу…" /> : null}
      {error ? <ErrorBox message={describeError(error, online)} action={<Button onClick={reload}>Повторить</Button>} /> : null}
      {loan ? (
        <dl className="details">
          <dt>Книга</dt>
          <dd>
            <Link to={`/books/${loan.book.id}`}>{loan.book.title}</Link>
          </dd>
          <dt>Читатель</dt>
          <dd>
            {loan.reader_name}, билет №{loan.ticket_number}
          </dd>
          <dt>E-mail</dt>
          <dd>{loan.reader_email}</dd>
          <dt>Выдана</dt>
          <dd>{formatDate(loan.issued_at)}</dd>
          <dt>Вернуть до</dt>
          <dd>{formatDate(loan.due_date)}</dd>
        </dl>
      ) : null}
    </main>
  );
}
