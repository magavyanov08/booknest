import { Link } from 'react-router-dom';
import { Badge } from '../../shared/ui/Badge';
import { Button } from '../../shared/ui/Button';
import { loanState } from './state';
import type { Loan } from './types';

interface LoanListProps {
  loans: readonly Loan[];
  today: string;
  showReader: boolean;
  returningId: number | null;
  onReturn: (loan: Loan) => void;
}

export function LoanList({ loans, today, showReader, returningId, onReturn }: LoanListProps) {
  return (
    <ul className="wishlist__list">
      {loans.map((loan) => {
        const state = loanState(loan, today);
        return (
          <li className="wishlist__item" key={loan.id}>
            <span>
              <Link className="wishlist__title" to={`/loans/${loan.id}`}>
                {loan.book.title}
              </Link>{' '}
              {showReader ? <span className="loan__reader">читатель №{loan.user_id} </span> : null}
              <Badge value={state.label} tone={state.tone} />
            </span>
            {loan.returned_at ? null : (
              <Button
                variant="ghost"
                disabled={returningId === loan.id}
                aria-label={`Вернуть: ${loan.book.title}`}
                onClick={() => {
                  onReturn(loan);
                }}
              >
                {returningId === loan.id ? 'Сохраняем…' : 'Вернуть'}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
