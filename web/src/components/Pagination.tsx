import { formatNumber } from '../lib/format';
import { Button } from './Button';

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pages, onChange }: PaginationProps) {
  return (
    <nav className="pager" aria-label="Страницы результатов">
      <Button
        variant="ghost"
        disabled={page <= 1}
        onClick={() => {
          onChange(page - 1);
        }}
      >
        ← Назад
      </Button>
      <p className="pager__info">
        Страница {formatNumber(page)} из {formatNumber(pages)}
      </p>
      <Button
        variant="ghost"
        disabled={page >= pages}
        onClick={() => {
          onChange(page + 1);
        }}
      >
        Вперёд →
      </Button>
    </nav>
  );
}
