# ЛР 6, часть A. Собственные хуки, слой API и Context

Ветка `lab-6a/hooks`, приложение — в папке `web/`.

## Запуск

```bash
cd web
npm install
npm run dev
```

Вместе с Vite запускается **эндпоинт-заглушка BookNest API** (`web/mock/booknest-api.ts`, подключён как плагин Vite). Она отвечает по адресу `/api/v1/…` с задержкой 400 мс и реализует тот же контракт, что FastAPI-сервер в ЛР 7: конверт `{items, total, page, size}`, `GET/POST/PATCH/DELETE /books`, `GET /authors`, коды 200/201/204/404/409/422. Режим сбоя — `?api=broken` в адресе страницы: все запросы получают 500, клиент один раз повторяет запрос через 1 с и показывает ошибку.

Каталог переведён с Open Library на собственный API: в ЛР 6B формы создают и редактируют книги, а в ЛР 10 клиент подключается к настоящему backend без изменения компонентов.

## Структура по слоям

```
src/
  app/        App, SiteHeader, стили — сборка приложения
  pages/      CatalogPage — страницы
  features/
    books/    api.ts, lib.ts, types.ts, hooks/{useBooks,useBook,useAuthors}, components/
    wishlist/ store.ts (внешнее хранилище + useWishlist), WishlistPanel
    theme/    ThemeContext, ThemeProvider, useTheme, ThemeToggle
    auth/     AuthContext, AuthProvider (заглушка), useAuth, UserMenu
  shared/
    api/      client.ts (единственное место с fetch), errors.ts
    hooks/    useFetch, useDebounce, useStoredState, useOnline, useModalDialog
    ui/       Button, Badge, Spinner, EmptyState, ErrorBox, Modal, Pagination, Cover
    lib/      format, errors
```

Направление зависимостей `app → pages → features → shared` проверяет ESLint (`no-restricted-imports` по слоям), а `fetch` за пределами `shared/api` запрещён правилом `no-restricted-globals`. Попытка импортировать `app` из `shared` даёт ошибку «shared не зависит от верхних слоёв».

## Хуки

| Хук | Что делает |
|---|---|
| `useFetch<T>(key, loader)` | универсальная загрузка: `{data, isLoading, error, reload}`. Запрос перезапускается при смене `key`; в функции очистки — `controller.abort()`. Загрузчик передаётся через `useEffectEvent`, поэтому в зависимостях эффекта только ключ и правило `exhaustive-deps` выполняется без отключений |
| `useBooks(query)` | список книг поверх `useFetch` |
| `useBook(id)` | одна книга; `null` — ничего не загружать |
| `useAuthors()` | справочник авторов для формы ЛР 6B |
| `useDebounce(value, delay)` | задержка поискового запроса 400 мс |
| `useWishlist()` | список желаемого через `useSyncExternalStore`: шапка и панель читают одно хранилище, вкладки синхронизируются событием `storage` |

Компоненты не знают о сети: `SearchResults` получает только `data / isLoading / error`.

## Context

Context используется только для темы (`ThemeContext`) и текущего пользователя (`AuthContext`, вход — заглушка «Войти / Выйти» в шапке, реальная авторизация будет в ЛР 9). Данные страниц через Context не передаются.

## Проверка гонки запросов

Жанр переключён четыре раза подряд с интервалом 80 мс (Playwright, реальный браузер):

| Запрос | Итог |
|---|---|
| `/api/v1/books?genre=classic…` | отменён |
| `/api/v1/books?genre=sci-fi…` | отменён |
| `/api/v1/books?genre=fantasy…` | отменён |
| `/api/v1/books?genre=detective…` | завершён |

На экране — 7 детективов: устаревшие ответы не могут перезаписать актуальный. При вводе «Толстой» в поиск ушёл **один** запрос вместо семи — работает `useDebounce`.

## Проверки

| Проверка | Результат |
|---|---|
| `npm run typecheck` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) | без ошибок |
| `npm run lint` | 0 ошибок, 0 предупреждений |
| `npm test` (Vitest) | 13 тестов: библиотека запросов, список желаемого, разбор 422/409, заглушка API |
| `npm run build` | успешно |

![Каталог](lab6/a-catalog.png)

![Карточка книги](lab6/a-details-modal.png)
