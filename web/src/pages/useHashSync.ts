import { useEffect } from 'react';
import { queryToParams, sameQuery, sanitizeQuery } from '../features/books/lib';
import type { BookQuery } from '../features/books/types';

export function readHashQuery(): BookQuery | null {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash || hash.startsWith('book=')) return null;
  return sanitizeQuery(Object.fromEntries(new URLSearchParams(hash).entries()));
}

export function useHashSync(query: BookQuery, apply: (query: BookQuery) => void) {
  useEffect(() => {
    const hash = new URLSearchParams(queryToParams(query)).toString();
    const next = hash ? `#${hash}` : window.location.pathname + window.location.search;
    if (window.location.hash !== (hash ? `#${hash}` : '')) window.history.replaceState(null, '', next);
  }, [query]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readHashQuery();
      if (next && !sameQuery(next, query)) apply(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [query, apply]);
}
