import { Button } from '../../../shared/ui/Button';
import { GENRES, isGenre, isSort, SORTS } from '../lib';
import type { BookQuery } from '../types';

interface FiltersPanelProps {
  query: BookQuery;
  onChange: (patch: Partial<BookQuery>) => void;
  onReset: () => void;
}

export function FiltersPanel({ query, onChange, onReset }: FiltersPanelProps) {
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
          Поиск по каталогу
        </h2>
        <p className="field">
          <label htmlFor="q">Название или автор</label>
          <input
            type="search"
            id="q"
            name="q"
            maxLength={100}
            autoComplete="off"
            placeholder="Например, Толстой"
            aria-describedby="q-hint"
            value={query.q}
            onChange={(event) => {
              onChange({ q: event.target.value });
            }}
          />
          <small className="field__hint" id="q-hint">
            Поиск начнётся сам, когда вы перестанете печатать
          </small>
        </p>
        <p className="field">
          <label htmlFor="genre">Жанр</label>
          <select
            id="genre"
            name="genre"
            value={query.genre}
            onChange={(event) => {
              const { value } = event.target;
              onChange({ genre: isGenre(value) ? value : '' });
            }}
          >
            <option value="">Все жанры</option>
            {GENRES.map((option) => (
              <option key={option.value} value={option.value}>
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
            value={query.sort}
            onChange={(event) => {
              const { value } = event.target;
              if (isSort(value)) onChange({ sort: value });
            }}
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </p>
        <p className="field field--check">
          <input
            type="checkbox"
            id="available"
            name="available"
            checked={query.availableOnly}
            onChange={(event) => {
              onChange({ availableOnly: event.target.checked });
            }}
          />
          <label htmlFor="available">Только доступные</label>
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
