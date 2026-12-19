import type { ReactNode } from 'react';
import type { Book } from '../types';
import { BookCard } from './BookCard';

interface BookListProps {
  books: readonly Book[];
  isWished: (id: number) => boolean;
  onToggleWish: (book: Book) => void;
  renderTitle: (book: Book) => ReactNode;
}

export function BookList({ books, isWished, onToggleWish, renderTitle }: BookListProps) {
  return (
    <ul className="card-grid">
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} inWishlist={isWished(book.id)} onToggleWish={onToggleWish} title={renderTitle(book)} />
        </li>
      ))}
    </ul>
  );
}
