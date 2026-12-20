import type { Book } from '../types';
import { BookCard } from './BookCard';

interface BookListProps {
  books: readonly Book[];
  isWished: (id: number) => boolean;
  onToggleWish: (book: Book) => void;
}

export function BookList({ books, isWished, onToggleWish }: BookListProps) {
  return (
    <ul className="card-grid">
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} inWishlist={isWished(book.id)} onToggleWish={onToggleWish} />
        </li>
      ))}
    </ul>
  );
}
