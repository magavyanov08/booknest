import { useEffect, useState } from 'react';
import { getBookDetails, toErrorInfo } from '../api/books';
import { isAbortError } from '../api/client';
import { isValidWorkId } from '../lib/books';
import type { DetailsState } from '../types';

interface Settled {
  key: string;
  state: DetailsState;
}

export function useBookDetails(id: string, attempt: number): DetailsState {
  const key = `${id}#${attempt}`;
  const valid = isValidWorkId(id);
  const [settled, setSettled] = useState<Settled | null>(null);

  useEffect(() => {
    if (!valid) return undefined;
    const controller = new AbortController();

    getBookDetails(id, controller.signal)
      .then((book) => {
        setSettled({ key, state: { status: 'success', book } });
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setSettled({ key, state: { status: 'error', error: toErrorInfo(error) } });
      });

    return () => {
      controller.abort();
    };
  }, [id, key, valid]);

  if (!valid) return { status: 'error', error: { status: 404, kind: 'http' } };
  if (settled?.key === key) return settled.state;
  return { status: 'loading' };
}
