import type { Book } from '../types';
import { BookCard } from './BookCard';

interface BookListProps {
  books: readonly Book[];
  wishedIds: ReadonlySet<string>;
  onToggleWish: (book: Book) => void;
  onOpen: (id: string) => void;
}

export function BookList({ books, wishedIds, onToggleWish, onOpen }: BookListProps) {
  return (
    <ul className="card-grid">
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} inWishlist={wishedIds.has(book.id)} onToggleWish={onToggleWish} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
