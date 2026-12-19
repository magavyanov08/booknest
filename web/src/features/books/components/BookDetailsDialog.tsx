import { describeError } from '../../../shared/lib/errors';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { Spinner } from '../../../shared/ui/Spinner';
import { useBook } from '../hooks/useBook';
import type { Book } from '../types';
import { BookDetailsView } from './BookDetailsView';

interface BookDetailsDialogProps {
  id: number;
  online: boolean;
  isWished: (id: number) => boolean;
  onToggleWish: (book: Book) => void;
  onClose: () => void;
}

export function BookDetailsDialog({ id, online, isWished, onToggleWish, onClose }: BookDetailsDialogProps) {
  const { data, isLoading, error, reload } = useBook(id);
  return (
    <Modal title={data?.title ?? 'Книга'} onClose={onClose}>
      {isLoading && <Spinner label="Загружаем книгу…" />}
      {error && <ErrorBox message={describeError(error, online)} action={<Button onClick={reload}>Повторить</Button>} />}
      {data && (
        <BookDetailsView
          book={data}
          actions={
            <Button
              aria-pressed={isWished(data.id)}
              onClick={() => {
                onToggleWish(data);
              }}
            >
              {isWished(data.id) ? 'В моём списке' : 'Хочу прочитать'}
            </Button>
          }
        />
      )}
    </Modal>
  );
}
