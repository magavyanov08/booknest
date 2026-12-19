export type SortOption = 'relevance' | 'new' | 'rating';

export type GenreKey =
  | ''
  | 'Classic Literature'
  | 'Science fiction'
  | 'Fantasy'
  | 'Dystopias'
  | 'Detective and mystery stories';

export type LoadStatus = 'loading' | 'success' | 'empty' | 'error';

export type EmptyReason = 'short' | 'nothing';

export type ApiErrorKind = 'http' | 'network' | 'parse';

export type Theme = 'light' | 'dark';

export interface Filters {
  query: string;
  genre: GenreKey;
  sort: SortOption;
  page: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number | null;
  coverId: number | null;
  rating: number | null;
  editions: number | null;
}

export interface WishItem {
  id: string;
  title: string;
  author: string;
  year: number | null;
  coverId: number | null;
}

export interface BookDetails {
  id: string;
  title: string;
  description: string;
  year: string | null;
  coverId: number | null;
  subjects: string[];
  authors: string[];
  rating: number | null;
  ratingCount: number;
  ratingsFailed: boolean;
}

export interface SearchResult {
  total: number;
  books: Book[];
}

export interface ErrorInfo {
  status: number;
  kind: ApiErrorKind;
}

export interface ErrorMessage {
  title: string;
  text: string;
}

export type SearchState =
  | { status: 'loading' }
  | { status: 'success'; total: number; books: Book[] }
  | { status: 'empty'; reason: EmptyReason }
  | { status: 'error'; error: ErrorInfo };

export type DetailsState =
  | { status: 'loading' }
  | { status: 'success'; book: BookDetails }
  | { status: 'error'; error: ErrorInfo };
