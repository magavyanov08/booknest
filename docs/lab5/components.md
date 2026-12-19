# ЛР 5 — Дерево компонентов и владельцы состояния

Схема составлена до написания кода и сверена с итоговым деревом (`react-tree.txt`, скриншот `screenshots/00-component-tree.png`).

```mermaid
graph TD
  App["App<br/>состояние: filters, wishlist, openedId, attempt"]
  App --> SiteHeader
  SiteHeader --> Badge1["Badge (счётчик списка)"]
  SiteHeader --> ThemeToggle
  App --> FiltersPanel["FiltersPanel (контролируемая форма)"]
  FiltersPanel --> Button1["Button"]
  App --> SearchResults
  SearchResults --> Spinner
  SearchResults --> BookList
  BookList --> BookCard
  BookCard --> Cover
  BookCard --> Badge2["Badge (рейтинг)"]
  BookCard --> Button2["Button «Хочу прочитать»"]
  SearchResults --> Pagination
  SearchResults --> EmptyState1["EmptyState (нет результатов)"]
  SearchResults --> ErrorBox1["ErrorBox (ошибка поиска)"]
  App --> WishlistPanel
  WishlistPanel --> EmptyState2["EmptyState (пустой список)"]
  App --> BookDetailsDialog["BookDetailsDialog<br/>состояние: attempt"]
  BookDetailsDialog --> Modal
  BookDetailsDialog --> Spinner2["Spinner"]
  BookDetailsDialog --> ErrorBox2["ErrorBox (ошибка деталей)"]
  BookDetailsDialog --> BookDetailsView
```

## Где живёт состояние и почему

| Состояние | Владелец | Почему здесь |
|---|---|---|
| `filters` (запрос, жанр, сортировка, страница) | `App` | Нужны сразу трём ветвям: `FiltersPanel` их меняет, `SearchResults` по ним загружает данные, `Pagination` меняет страницу. Ближайший общий предок — `App`, поэтому состояние поднято туда. |
| `wishlist` | `App` (через `useStoredState`, сохраняется в `localStorage`) | Используется в шапке (счётчик), в карточках (`aria-pressed`), в панели «Мой список» и в окне книги. |
| `openedId` (открытая книга) | `App` | Окно открывают и карточки, и пункты списка желаемого. |
| `attempt` (повтор запроса) | `App` для поиска, `BookDetailsDialog` для деталей | Каждая кнопка «Повторить» перезапускает только свой запрос. |
| Результат загрузки | хуки `useBookSearch`, `useBookDetails` | Сетевое состояние инкапсулировано в хуке, компоненты получают готовое значение `loading / success / empty / error`. |
| Тема | хук `useTheme` | Хранится в `localStorage`, атрибут на `<html>` ставит хук, а не компонент. |

## Производные данные

Не хранятся в состоянии, а вычисляются при рендере:

- `wishedIds` — `Set` идентификаторов из `wishlist` (`useMemo`);
- число страниц — `totalPages(total)`;
- заголовок «Найдено: N книг», счётчики в бейджах;
- отложенный запрос — `useDebouncedValue(filters.query, 350)`.

## Презентационные компоненты (без собственного состояния)

`Button`, `Badge`, `Spinner`, `EmptyState`, `ErrorBox`, `Cover`, `BookCard`, `BookList`, `Pagination`, `FiltersPanel`, `SiteHeader`, `ThemeToggle`, `WishlistPanel`, `SearchResults`, `BookDetailsView`, `Modal` — 16 из 17. Состояние есть только у `App` и `BookDetailsDialog`.

## Переиспользование

| Компонент | Где применён |
|---|---|
| `Button` | фильтры, карточка, пагинация (2), пустое состояние, ошибка, список желаемого, окно книги |
| `Badge` | счётчик в шапке, рейтинг в карточке, рейтинг в окне книги, заголовок «Мой список» |
| `Spinner` | загрузка каталога, загрузка окна книги |
| `EmptyState` | «Ничего не найдено» / «Введите запрос», «Список пуст» |
| `ErrorBox` | ошибка поиска, ошибка загрузки книги |
