import type { Filters, GenreKey, SortOption } from '../types';
import { GENRES, MIN_QUERY_LENGTH, SORTS } from '../lib/books';
import { Button } from './Button';

interface FiltersPanelProps {
  filters: Filters;
  onChange: (patch: Partial<Filters>) => void;
  onReset: () => void;
}

export function FiltersPanel({ filters, onChange, onReset }: FiltersPanelProps) {
  return (
    <aside className="catalog__filters filters" aria-labelledby="filters-title">
      <form
        className="filters__form"
        role="search"
        aria-labelledby="filters-title"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <h2 className="filters__title" id="filters-title">
          Поиск в Open Library
        </h2>
        <p className="field">
          <label htmlFor="q">Название или автор</label>
          <input
            type="search"
            id="q"
            name="q"
            maxLength={100}
            autoComplete="off"
            placeholder="Например, tolkien"
            aria-describedby="q-hint"
            value={filters.query}
            onChange={(event) => {
              onChange({ query: event.target.value });
            }}
          />
          <small className="field__hint" id="q-hint">
            Не менее {MIN_QUERY_LENGTH} символов, поиск начнётся сам
          </small>
        </p>
        <p className="field">
          <label htmlFor="genre">Жанр</label>
          <select
            id="genre"
            name="genre"
            value={filters.genre}
            onChange={(event) => {
              const genre = GENRES.find((option) => option.value === event.target.value)?.value ?? '';
              onChange({ genre: genre satisfies GenreKey });
            }}
          >
            {GENRES.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </p>
        <p className="field">
          <label htmlFor="sort">Сортировка</label>
          <select
            id="sort"
            name="sort"
            value={filters.sort}
            onChange={(event) => {
              const sort = SORTS.find((option) => option.value === event.target.value)?.value ?? 'relevance';
              onChange({ sort: sort satisfies SortOption });
            }}
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </p>
        <p className="form__actions">
          <Button variant="ghost" onClick={onReset}>
            Сбросить фильтры
          </Button>
        </p>
      </form>
    </aside>
  );
}
