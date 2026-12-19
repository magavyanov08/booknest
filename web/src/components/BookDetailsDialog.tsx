import { useState } from 'react';
import type { WishItem } from '../types';
import { describeError } from '../lib/books';
import { useBookDetails } from '../hooks/useBookDetails';
import { BookDetailsView } from './BookDetailsView';
import { Button } from './Button';
import { ErrorBox } from './ErrorBox';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

interface BookDetailsDialogProps {
  id: string;
  online: boolean;
  isWished: (id: string) => boolean;
  onToggleWish: (item: WishItem) => void;
  onClose: () => void;
}

export function BookDetailsDialog({ id, online, isWished, onToggleWish, onClose }: BookDetailsDialogProps) {
  const [attempt, setAttempt] = useState(0);
  const state = useBookDetails(id, attempt);

  const title = state.status === 'success' ? state.book.title : 'Книга';

  return (
    <Modal title={title} onClose={onClose}>
      {state.status === 'loading' && <Spinner label="Загружаем информацию о книге…" />}
      {state.status === 'error' &&
        (state.error.status === 404 ? (
          <ErrorBox message={{ title: 'Книга не найдена', text: 'Книги с таким идентификатором нет в Open Library.' }} />
        ) : (
          <ErrorBox
            message={describeError(state.error, online)}
            action={
              <Button
                onClick={() => {
                  setAttempt((value) => value + 1);
                }}
              >
                Повторить
              </Button>
            }
          />
        ))}
      {state.status === 'success' && (
        <BookDetailsView
          book={state.book}
          inWishlist={isWished(state.book.id)}
          onToggleWish={() => {
            const { book } = state;
            onToggleWish({
              id: book.id,
              title: book.title,
              author: book.authors.join(', ') || 'Автор неизвестен',
              year: null,
              coverId: book.coverId,
            });
          }}
        />
      )}
    </Modal>
  );
}
