import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, type DefaultValues } from 'react-hook-form';
import { useBlocker } from 'react-router-dom';
import { ApiError } from '../../../shared/api/client';
import { errorText, fieldIssues } from '../../../shared/api/errors';
import { Button } from '../../../shared/ui/Button';
import { fieldA11y } from '../../../shared/ui/fieldA11y';
import { FieldMessage } from '../../../shared/ui/FieldMessage';
import { Modal } from '../../../shared/ui/Modal';
import { GENRES } from '../lib';
import type { AuthorRef } from '../types';
import { bookFormSchema, FIELD_FROM_SERVER, type BookFormField, type BookFormValues } from './schema';

interface BookFormProps {
  mode: 'create' | 'edit';
  authors: readonly AuthorRef[];
  defaultValues: DefaultValues<BookFormValues>;
  onSubmit: (values: BookFormValues, dirty: Partial<Record<BookFormField, unknown>>) => Promise<void>;
}

export function BookForm({ mode, authors, defaultValues, onSubmit }: BookFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty, isSubmitSuccessful, dirtyFields },
  } = useForm<BookFormValues>({ resolver: zodResolver(bookFormSchema), mode: 'onBlur', defaultValues });

  const blocker = useBlocker(isDirty && !isSubmitSuccessful && !isSubmitting);

  useEffect(() => {
    if (!isDirty || isSubmitSuccessful) return undefined;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [isDirty, isSubmitSuccessful]);

  const submit = async (values: BookFormValues) => {
    try {
      await onSubmit(values, dirtyFields);
    } catch (error) {
      const issues = fieldIssues(error);
      const known = issues.filter((issue) => issue.field in FIELD_FROM_SERVER);
      for (const [index, issue] of known.entries()) {
        const field = FIELD_FROM_SERVER[issue.field];
        if (field) setError(field, { type: 'server', message: issue.message }, { shouldFocus: index === 0 });
      }
      if (error instanceof ApiError && error.status === 409) {
        setError('isbn', { type: 'server', message: errorText(error) ?? 'Такой ISBN уже есть в каталоге' }, { shouldFocus: true });
        return;
      }
      if (known.length === 0) {
        setError('root.server', {
          type: 'server',
          message:
            error instanceof ApiError && error.kind === 'network'
              ? 'Нет соединения с сервером. Данные формы сохранены — попробуйте ещё раз.'
              : `Не удалось сохранить книгу${error instanceof ApiError && error.status ? ` (код ${error.status})` : ''}. Попробуйте позже.`,
        });
      }
    }
  };

  const err = (field: BookFormField) => errors[field]?.message;

  return (
    <>
      <form className="form book-form" noValidate onSubmit={(event) => void handleSubmit(submit)(event)}>
        {errors.root?.server ? (
          <p className="form__error" role="alert">
            {errors.root.server.message}
          </p>
        ) : null}
        <p className="field book-form__wide">
          <label htmlFor="title">Название</label>
          <input type="text" autoComplete="off" {...fieldA11y('title', err('title'))} {...register('title')} />
          <FieldMessage id="title-error" message={err('title')} />
        </p>
        <p className="field">
          <label htmlFor="authorId">Автор</label>
          <select {...fieldA11y('authorId', err('authorId'))} {...register('authorId', { valueAsNumber: true })}>
            <option value="">Выберите автора</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
          <FieldMessage id="authorId-error" message={err('authorId')} />
        </p>
        <p className="field">
          <label htmlFor="genre">Жанр</label>
          <select {...fieldA11y('genre', err('genre'))} {...register('genre')}>
            <option value="">Выберите жанр</option>
            {GENRES.map((genre) => (
              <option key={genre.value} value={genre.value}>
                {genre.label}
              </option>
            ))}
          </select>
          <FieldMessage id="genre-error" message={err('genre')} />
        </p>
        <p className="field">
          <label htmlFor="isbn">ISBN-13</label>
          <input type="text" inputMode="numeric" autoComplete="off" {...fieldA11y('isbn', err('isbn'), true)} {...register('isbn')} />
          <small className="field__hint" id="isbn-hint">
            13 цифр без дефисов, например 9785170000012
          </small>
          <FieldMessage id="isbn-error" message={err('isbn')} />
        </p>
        <p className="field">
          <label htmlFor="year">Год издания</label>
          <input type="number" inputMode="numeric" {...fieldA11y('year', err('year'))} {...register('year', { valueAsNumber: true })} />
          <FieldMessage id="year-error" message={err('year')} />
        </p>
        <p className="field">
          <label htmlFor="pages">Страниц</label>
          <input type="number" inputMode="numeric" {...fieldA11y('pages', err('pages'))} {...register('pages', { valueAsNumber: true })} />
          <FieldMessage id="pages-error" message={err('pages')} />
        </p>
        <p className="field">
          <label htmlFor="copiesTotal">Всего экземпляров</label>
          <input
            type="number"
            inputMode="numeric"
            {...fieldA11y('copiesTotal', err('copiesTotal'))}
            {...register('copiesTotal', { valueAsNumber: true, deps: ['copiesAvailable'] })}
          />
          <FieldMessage id="copiesTotal-error" message={err('copiesTotal')} />
        </p>
        <p className="field">
          <label htmlFor="copiesAvailable">Доступно для выдачи</label>
          <input
            type="number"
            inputMode="numeric"
            {...fieldA11y('copiesAvailable', err('copiesAvailable'), true)}
            {...register('copiesAvailable', { valueAsNumber: true })}
          />
          <small className="field__hint" id="copiesAvailable-hint">
            Не больше, чем всего экземпляров
          </small>
          <FieldMessage id="copiesAvailable-error" message={err('copiesAvailable')} />
        </p>
        <p className="field book-form__wide">
          <label htmlFor="description">Описание</label>
          <textarea rows={4} {...fieldA11y('description', err('description'), true)} {...register('description')} />
          <small className="field__hint" id="description-hint">
            Необязательно, до 2000 символов
          </small>
          <FieldMessage id="description-error" message={err('description')} />
        </p>
        <p className="form__actions book-form__wide">
          <Button type="submit" disabled={isSubmitting} aria-disabled={isSubmitting}>
            {isSubmitting ? 'Сохраняем…' : mode === 'create' ? 'Добавить книгу' : 'Сохранить изменения'}
          </Button>
        </p>
      </form>
      {blocker.state === 'blocked' ? (
        <Modal title="Несохранённые изменения" onClose={blocker.reset}>
          <h2>Уйти без сохранения?</h2>
          <p>В форме есть несохранённые изменения. Если уйти со страницы, они пропадут.</p>
          <p className="form__actions">
            <Button onClick={blocker.reset}>Остаться</Button>
            <Button variant="ghost" onClick={blocker.proceed}>
              Уйти без сохранения
            </Button>
          </p>
        </Modal>
      ) : null}
    </>
  );
}
