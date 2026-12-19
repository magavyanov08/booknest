import { useEffect, useState } from 'react';
import { searchBooks, toErrorInfo } from '../api/books';
import { isAbortError } from '../api/client';
import { isQueryTooShort } from '../lib/books';
import type { Filters, SearchState } from '../types';

interface Settled {
  key: string;
  state: SearchState;
}

export function useBookSearch(filters: Filters, attempt: number): SearchState {
  const key = `${JSON.stringify(filters)}#${attempt}`;
  const tooShort = isQueryTooShort(filters.query);
  const [settled, setSettled] = useState<Settled | null>(null);

  useEffect(() => {
    if (tooShort) return undefined;
    const controller = new AbortController();

    searchBooks(filters, controller.signal)
      .then(({ total, books }) => {
        setSettled({
          key,
          state: books.length > 0 ? { status: 'success', total, books } : { status: 'empty', reason: 'nothing' },
        });
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setSettled({ key, state: { status: 'error', error: toErrorInfo(error) } });
      });

    return () => {
      controller.abort();
    };
  }, [filters, key, tooShort]);

  if (tooShort) return { status: 'empty', reason: 'short' };
  if (settled?.key === key) return settled.state;
  return { status: 'loading' };
}
