import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { parseBookId } from '../features/books/lib';
import { returnLoan } from '../features/loans/api';
import { useLoan } from '../features/loans/hooks';
import { localDate } from '../features/loans/schema';
import { formatDate, loanState } from '../features/loans/state';
import { errorText } from '../shared/api/errors';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Badge } from '../shared/ui/Badge';
import { Breadcrumbs } from '../shared/ui/Breadcrumbs';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';
import { NotFoundPage } from './NotFoundPage';

export function LoanPage() {
  const id = parseBookId(useParams().loanId);
  const { data: loan, isLoading, error, reload } = useLoan(id);
  const online = useOnlineStatus();
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (id === null || error?.status === 404) return <NotFoundPage title="Выдача не найдена" text="Такой записи о выдаче нет." />;

  const onReturn = () => {
    setSaving(true);
    setActionError(null);
    returnLoan(id)
      .then(reload)
      .catch((reason: unknown) => {
        setActionError(errorText(reason) ?? 'Не удалось отметить возврат.');
      })
      .finally(() => {
        setSaving(false);
      });
  };

  const state = loan ? loanState(loan, localDate()) : null;

  return (
    <main className="page__main" id="content">
      <title>{`Выдача №${id} — BookNest`}</title>
      <Breadcrumbs items={[{ label: 'Выдачи', to: '/loans' }, { label: `Выдача №${id}` }]} />
      <h1>Выдача №{id}</h1>
      {isLoading ? <Spinner label="Загружаем выдачу…" /> : null}
      {error ? <ErrorBox message={describeError(error, online)} action={<Button onClick={reload}>Повторить</Button>} /> : null}
      {actionError ? (
        <p className="form__error" role="alert">
          {actionError}
        </p>
      ) : null}
      {loan && state ? (
        <>
          <dl className="details">
            <dt>Книга</dt>
            <dd>
              <Link to={`/books/${loan.book.id}`}>{loan.book.title}</Link>
            </dd>
            <dt>Читатель</dt>
            <dd>№{loan.user_id}</dd>
            <dt>Выдана</dt>
            <dd>{formatDate(loan.issued_at)}</dd>
            <dt>Вернуть до</dt>
            <dd>{formatDate(loan.due_at)}</dd>
            <dt>Состояние</dt>
            <dd>
              <Badge value={state.label} tone={state.tone} />
            </dd>
          </dl>
          {loan.returned_at ? null : (
            <p className="form__actions">
              <Button onClick={onReturn} disabled={saving}>
                {saving ? 'Сохраняем…' : 'Отметить возврат'}
              </Button>
            </p>
          )}
        </>
      ) : null}
    </main>
  );
}
