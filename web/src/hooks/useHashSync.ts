import { useEffect } from 'react';
import { filtersToHash, hashToFilters } from '../lib/books';
import type { Filters } from '../types';

export function readHashFilters(): Filters | null {
  return hashToFilters(window.location.hash);
}

export function useHashSync(filters: Filters, onExternalChange: (filters: Filters) => void) {
  useEffect(() => {
    const hash = filtersToHash(filters);
    if (hash !== window.location.hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
    }
  }, [filters]);

  useEffect(() => {
    const listener = () => {
      const next = readHashFilters();
      if (next) onExternalChange(next);
    };
    window.addEventListener('hashchange', listener);
    return () => {
      window.removeEventListener('hashchange', listener);
    };
  }, [onExternalChange]);
}
