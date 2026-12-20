import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ApiError } from '../../shared/api/client';
import { errorText, fieldIssues } from '../../shared/api/errors';
import { Button } from '../../shared/ui/Button';
import { fieldA11y } from '../../shared/ui/fieldA11y';
import { FieldMessage } from '../../shared/ui/FieldMessage';
import { borrowSchema, localDate, MAX_LOAN_DAYS, type BorrowValues } from './schema';

interface BorrowFormProps {
  disabled: boolean;
  onSubmit: (values: BorrowValues) => Promise<void>;
}

export function BorrowForm({ disabled, onSubmit }: BorrowFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BorrowValues>({ resolver: zodResolver(borrowSchema), defaultValues: { dueDate: localDate(14) } });

  const submit = async (values: BorrowValues) => {
    try {
      await onSubmit(values);
    } catch (error) {
      const issue = fieldIssues(error)[0];
      const message =
        issue?.message ?? (error instanceof ApiError ? errorText(error) : null) ?? 'Не удалось взять книгу. Попробуйте позже.';
      setError('dueDate', { type: 'server', message }, { shouldFocus: true });
    }
  };

  return (
    <form className="borrow" noValidate onSubmit={(event) => void handleSubmit(submit)(event)} aria-label="Взять книгу">
      <p className="field">
        <label htmlFor="dueDate">Верну до</label>
        <input
          type="date"
          min={localDate(1)}
          max={localDate(MAX_LOAN_DAYS)}
          {...fieldA11y('dueDate', errors.dueDate?.message)}
          {...register('dueDate')}
        />
        <FieldMessage id="dueDate-error" message={errors.dueDate?.message} />
      </p>
      <Button type="submit" disabled={disabled || isSubmitting}>
        {isSubmitting ? 'Оформляем…' : disabled ? 'Все экземпляры выданы' : 'Взять книгу'}
      </Button>
    </form>
  );
}
