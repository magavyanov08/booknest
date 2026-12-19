import { useState } from 'react';
import { useFetch } from '../../../shared/hooks/useFetch';
import { listBooks } from '../api';
import { INITIAL_QUERY } from '../lib';
import type { Book, BookQuery } from '../types';

type Filter = Pick<BookQuery, 'genre' | 'sort'>;

interface Accumulated {
  key: string;
  pages: readonly (readonly Book[])[];
  total: number;
}

export function usePaginatedBooks(filter: Filter) {
  const key = `${filter.genre}|${filter.sort}`;
  const [requested, setRequested] = useState({ key, page: 1 });
  const [acc, setAcc] = useState<Accumulated>({ key, pages: [], total: 0 });

  const current: Accumulated = acc.key === key ? acc : { key, pages: [], total: 0 };
  if (current !== acc) setAcc(current);
  const page = requested.key === key ? requested.page : 1;

  const query: BookQuery = { ...INITIAL_QUERY, ...filter, page };
  const { data, isLoading, error, reload } = useFetch(`paged:${key}:${page}`, (signal) => listBooks(query, signal));

  if (data && current.key === key && data.page === current.pages.length + 1) {
    setAcc({ key, pages: [...current.pages, data.items], total: data.total });
  }

  const items = current.pages.flat();
  const hasMore = current.pages.length === 0 || items.length < current.total;

  return {
    items,
    total: current.total,
    isLoading,
    error,
    hasMore,
    reload,
    loadMore: () => {
      if (!isLoading && hasMore) setRequested({ key, page: current.pages.length + 1 });
    },
  };
}
