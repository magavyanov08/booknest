export interface Loan {
  id: number;
  book: { id: number; title: string };
  reader_name: string;
  reader_email: string;
  ticket_number: number;
  issued_at: string;
  due_date: string;
}

export interface LoanInput {
  book_id: number;
  reader_name: string;
  reader_email: string;
  ticket_number: number;
  issued_at: string;
  due_date: string;
}
