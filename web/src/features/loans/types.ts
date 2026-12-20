export interface Loan {
  id: number;
  book: { id: number; title: string };
  user_id: number;
  issued_at: string;
  due_at: string;
  returned_at: string | null;
}

export interface LoanInput {
  book_id: number;
  user_id?: number;
  issued_at?: string;
  due_at: string;
}

export interface Reader {
  id: number;
  email: string;
  full_name: string;
  ticket_number: number;
}
