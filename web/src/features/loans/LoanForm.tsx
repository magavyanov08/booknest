import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues } from 'react-hook-form';
import { ApiError } from '../../shared/api/client';
import { errorText, fieldIssues } from '../../shared/api/errors';
import { Button } from '../../shared/ui/Button';
import { fieldA11y } from '../../shared/ui/fieldA11y';
import { FieldMessage } from '../../shared/ui/FieldMessage';
import { LOAN_FIELD_FROM_SERVER, loanSchema, type LoanValues } from './schema';

interface LoanFormProps {
  books: readonly { id: number; title: string; copies_available: number }[];
  defaultValues: DefaultValues<LoanValues>;
  onSubmit: (values: LoanValues) => Promise<void>;
}

export function LoanForm({ books, defaultValues, onSubmit }: LoanFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoanValues>({ resolver: zodResolver(loanSchema), mode: 'onBlur', defaultValues });

  const submit = async (values: LoanValues) => {
    try {
      await onSubmit(values);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError('bookId', { type: 'server', message: errorText(error) ?? 'Книга недоступна' }, { shouldFocus: true });
        return;
      }
      const issues = fieldIssues(error).filter((issue) => issue.field in LOAN_FIELD_FROM_SERVER);
      for (const [index, issue] of issues.entries()) {
        const field = LOAN_FIELD_FROM_SERVER[issue.field];
        if (field) setError(field, { type: 'server', message: issue.message }, { shouldFocus: index === 0 });
      }
      if (issues.length === 0) {
        setError('root.server', { type: 'server', message: 'Не удалось оформить выдачу. Попробуйте позже.' });
      }
    }
  };

  const err = (field: keyof LoanValues) => errors[field]?.message;

  return (
    <form className="form book-form" noValidate onSubmit={(event) => void handleSubmit(submit)(event)}>
      {errors.root?.server ? (
        <p className="form__error" role="alert">
          {errors.root.server.message}
        </p>
      ) : null}
      <p className="field book-form__wide">
        <label htmlFor="bookId">Книга</label>
        <select {...fieldA11y('bookId', err('bookId'))} {...register('bookId', { valueAsNumber: true })}>
          <option value="">Выберите книгу</option>
          {books.map((book) => (
            <option key={book.id} value={book.id}>
              {book.title}
              {book.copies_available === 0 ? ' — все выданы' : ''}
            </option>
          ))}
        </select>
        <FieldMessage id="bookId-error" message={err('bookId')} />
      </p>
      <p className="field">
        <label htmlFor="readerName">Читатель</label>
        <input type="text" autoComplete="name" {...fieldA11y('readerName', err('readerName'))} {...register('readerName')} />
        <FieldMessage id="readerName-error" message={err('readerName')} />
      </p>
      <p className="field">
        <label htmlFor="readerEmail">E-mail</label>
        <input type="email" autoComplete="email" {...fieldA11y('readerEmail', err('readerEmail'))} {...register('readerEmail')} />
        <FieldMessage id="readerEmail-error" message={err('readerEmail')} />
      </p>
      <p className="field">
        <label htmlFor="ticketNumber">Номер читательского билета</label>
        <input
          type="number"
          inputMode="numeric"
          {...fieldA11y('ticketNumber', err('ticketNumber'))}
          {...register('ticketNumber', { valueAsNumber: true })}
        />
        <FieldMessage id="ticketNumber-error" message={err('ticketNumber')} />
      </p>
      <p className="field">
        <label htmlFor="issuedAt">Дата выдачи</label>
        <input type="date" {...fieldA11y('issuedAt', err('issuedAt'))} {...register('issuedAt', { deps: ['dueDate'] })} />
        <FieldMessage id="issuedAt-error" message={err('issuedAt')} />
      </p>
      <p className="field">
        <label htmlFor="dueDate">Дата возврата</label>
        <input type="date" {...fieldA11y('dueDate', err('dueDate'), true)} {...register('dueDate')} />
        <small className="field__hint" id="dueDate-hint">
          Позже даты выдачи; библиотека выдаёт книги не дольше чем на 60 дней
        </small>
        <FieldMessage id="dueDate-error" message={err('dueDate')} />
      </p>
      <p className="form__actions book-form__wide">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Сохраняем…' : 'Оформить выдачу'}
        </Button>
      </p>
    </form>
  );
}
