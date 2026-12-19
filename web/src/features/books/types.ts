export type Genre = 'classic' | 'sci-fi' | 'fantasy' | 'dystopia' | 'detective';

export type BookSort = 'title' | '-year' | 'year' | '-rating';

export interface AuthorRef {
  id: number;
  name: string;
}

export interface Book {
  id: number;
  title: string;
  isbn: string;
  year: number;
  genre: Genre;
  author: AuthorRef;
  pages: number;
  copies_total: number;
  copies_available: number;
  rating: number | null;
  description: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface BookQuery {
  q: string;
  genre: Genre | '';
  availableOnly: boolean;
  sort: BookSort;
  page: number;
}

export interface BookInput {
  title: string;
  isbn: string;
  year: number;
  genre: Genre;
  author_id: number;
  pages: number;
  copies_total: number;
  copies_available: number;
  description: string;
}
