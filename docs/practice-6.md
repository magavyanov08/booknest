# Практика 6. Компоненты и место состояния

Проект практики — React-приложение из ЛР 5–6 (`web/`), созданное шаблоном `react-ts` Vite. Ниже — соответствие пунктам практики.

| Пункт | Где |
|---|---|
| Разбор макета на компоненты, владельцы состояния | `docs/lab5/components.md` (схема), дерево React DevTools — `docs/lab5/screenshots/00-component-tree.png` |
| Типы `Book`, `Author`, жанр — union, а не `string` | `web/src/features/books/types.ts`: `type Genre = 'classic' \| 'sci-fi' \| …`, `AuthorRef` |
| Презентационный `<BookCard>` без состояния | `features/books/components/BookCard.tsx` |
| `<BookList>` через `map` со стабильным `key` | `key={book.id}`; `key={index}` запрещён правилом ESLint `no-restricted-syntax` |
| `<FiltersPanel>`, состояние фильтров у родителя | состояние живёт в адресе страницы (`useSearchParams` в `CatalogPage`), панель получает `query` и `onChange` |
| «Хочу прочитать» с иммутабельным обновлением | `toggleItem` в `features/wishlist/store.ts`: `filter` / `[...list, item]`, тест проверяет, что исходный массив не меняется |

## Самостоятельная часть: `<Badge variant>`

`shared/ui/Badge.tsx` принимает `tone: 'accent' | 'muted' | 'ok' | 'busy' | 'warn'`. Применён в трёх местах: наличие на карточке книги (`ok` — «в наличии: 2», `busy` — «выдана»), экземпляры на странице книги, счётчик «Мои книги» в шапке.

## Challenge: `<Modal>`

`shared/ui/Modal.tsx` + `shared/hooks/useModalDialog.ts`: содержимое через `children`, закрытие по Escape (`onCancel` нативного `<dialog>`), по клику вне окна (`event.target === event.currentTarget`), возврат фокуса на элемент, открывший окно (запоминается `document.activeElement` до `showModal()` и фокусируется в очистке эффекта). Этот же компонент — диалог «Уйти без сохранения?» в форме книги.

## Критерии

- [x] Все props типизированы, `any` запрещён линтером
- [x] Мутаций состояния нет
- [x] `key` — идентификатор
- [x] Обращений к `document` из компонентов нет (только в хуках `useModalDialog` и `ThemeProvider`)
- [x] `tsc -b` без ошибок
