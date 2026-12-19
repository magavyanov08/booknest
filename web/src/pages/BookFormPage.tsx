import { Link, useNavigate, useParams } from 'react-router-dom';
import { createBook, updateBook } from '../features/books/api';
import { BookForm } from '../features/books/form/BookForm';
import { toFormValues, toInput, toPatch, type BookFormField, type BookFormValues } from '../features/books/form/schema';
import { useAuthors } from '../features/books/hooks/useAuthors';
import { useBook } from '../features/books/hooks/useBook';
import { parseBookId } from '../features/books/lib';
import { useOnlineStatus } from '../shared/hooks/useOnlineStatus';
import { describeError } from '../shared/lib/errors';
import { Button } from '../shared/ui/Button';
import { ErrorBox } from '../shared/ui/ErrorBox';
import { Spinner } from '../shared/ui/Spinner';
import { NotFoundPage } from './NotFoundPage';

const EMPTY: Partial<BookFormValues> = { title: '', isbn: '', description: '', copiesAvailable: 1, copiesTotal: 1 };

export function BookFormPage() {
  const { bookId } = useParams();
  const mode = bookId === undefined ? 'create' : 'edit';
  const id = mode === 'edit' ? parseBookId(bookId) : null;
  const book = useBook(id);
  const authors = useAuthors();
  const navigate = useNavigate();
  const online = useOnlineStatus();

  if (mode === 'edit' && (id === null || book.error?.status === 404)) {
    return <NotFoundPage title="Книга не найдена" text="Нельзя отредактировать книгу, которой нет в каталоге." />;
  }

  const title = mode === 'create' ? 'Новая книга' : `Редактирование: ${book.data?.title ?? '…'}`;
  const loadError = authors.error ?? book.error;
  const ready = authors.data !== null && (mode === 'create' || book.data !== null);

  const submit = async (values: BookFormValues, dirty: Partial<Record<BookFormField, unknown>>) => {
    const saved = id === null ? await createBook(toInput(values)) : await updateBook(id, toPatch(values, dirty));
    void navigate(`/books/${saved.id}`);
  };

  return (
    <main className="page__main" id="content">
      <title>{`${title} — BookNest`}</title>
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <ol className="breadcrumbs__list">
          <li>
            <Link to="/books">Каталог</Link>
          </li>
          {book.data ? (
            <li>
              <Link to={`/books/${book.data.id}`}>{book.data.title}</Link>
            </li>
          ) : null}
          <li aria-current="page">{mode === 'create' ? 'Новая книга' : 'Редактирование'}</li>
        </ol>
      </nav>
      <h1>{title}</h1>
      {loadError ? (
        <ErrorBox
          message={describeError(loadError, online)}
          action={
            <Button
              onClick={() => {
                authors.reload();
                book.reload();
              }}
            >
              Повторить
            </Button>
          }
        />
      ) : null}
      {!ready && !loadError ? <Spinner label="Загружаем данные формы…" /> : null}
      {ready && authors.data ? (
        <BookForm
          key={book.data?.id ?? 'new'}
          mode={mode}
          authors={authors.data}
          defaultValues={book.data ? toFormValues(book.data) : EMPTY}
          onSubmit={submit}
        />
      ) : null}
    </main>
  );
}
