# BookNest

Веб-приложение книжного клуба университета: каталог книг, выдачи, роли читателя и библиотекаря. Сквозной учебный проект по дисциплине «Современные веб-технологии» (WEB 3210).

## Стек

| Часть | Технологии |
|---|---|
| Клиент (`web/`) | React 19, TypeScript (strict), Vite, React Router 7, react-hook-form + Zod, Vitest + Testing Library |
| Сервер (`api/`) | Python 3.12+, FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, JWT (PyJWT), bcrypt (passlib), pytest, ruff |
| База данных | PostgreSQL 16 |

## Схема БД

7 таблиц: `authors`, `books`, `genres`, `book_genres` (M:N), `users`, `profiles` (1:1), `loans`. ER-диаграмма, ограничения и обоснование `ON DELETE` — [`db/README.md`](db/README.md). Схема создаётся только миграциями Alembic (`api/migrations`).

## Переменные окружения

Сервер — `api/.env` (образец `api/.env.example`), все переменные с префиксом `BOOKNEST_`:

| Переменная | Обязательна | Назначение |
|---|---|---|
| `BOOKNEST_DATABASE_URL` | да | строка подключения SQLAlchemy, например `postgresql+psycopg://booknest:пароль@localhost:5432/booknest` |
| `BOOKNEST_SECRET_KEY` | да | ключ подписи JWT, получить: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `BOOKNEST_CORS_ORIGINS` | да | JSON-список разрешённых источников, например `["http://localhost:5173"]` |
| `BOOKNEST_ACCESS_TOKEN_MINUTES` | нет | срок жизни access-токена, 15–30 мин (по умолчанию 20) |
| `BOOKNEST_REFRESH_TOKEN_DAYS` | нет | срок жизни refresh-токена, 1–7 дней (по умолчанию 7) |
| `BOOKNEST_SQL_ECHO` | нет | `true` — печатать SQL в журнал |
| `BOOKNEST_TEST_DATABASE_URL`, `BOOKNEST_TEST_ADMIN_URL` | нет | база для тестов (пересоздаётся) и подключение для её создания |

Клиент — `web/.env` (образец `web/.env.example`):

| Переменная | Назначение |
|---|---|
| `API_PROXY_TARGET` | адрес API для dev-proxy Vite, например `http://localhost:8000`; клиент обращается к относительному `/api/v1` |

## Запуск

Нужны Python 3.12+, Node.js 22, PostgreSQL 16.

```bash
createdb booknest

cd api
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env              # заполнить DATABASE_URL и SECRET_KEY
alembic upgrade head
psql -d booknest -f ../db/seed.sql
uvicorn app.main:app --reload     # http://localhost:8000/docs

cd ../web
npm ci
cp .env.example .env
npm run dev                       # http://localhost:5173
```

Учётные записи из `db/seed.sql`, пароль `BookNest2026`: `librarian@booknest.local` (библиотекарь), `member3@booknest.local` … `member10@booknest.local` (читатели). Новые читатели регистрируются на `/register`.

## Запуск в Docker

Нужен только Docker с Compose v2.

```bash
cp .env.example .env              # задать POSTGRES_PASSWORD и BOOKNEST_SECRET_KEY
docker compose up -d --build      # db → api (миграции при старте) → web
docker compose --profile seed run --rm seed   # по желанию: демонстрационные данные
```

Приложение — http://localhost:8080 (единственный опубликованный порт; API доступен через тот же адрес по `/api`). Данные PostgreSQL хранятся в именованном томе `pgdata` и переживают `docker compose down` / `up`; полностью удалить — `docker compose down -v`.

Переменные корневого `.env` (Compose):

| Переменная | Обязательна | Назначение |
|---|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | да | учётная запись и база PostgreSQL; из них собирается `BOOKNEST_DATABASE_URL` для API (хост — имя сервиса `db`) |
| `BOOKNEST_SECRET_KEY` | да | ключ подписи JWT |
| `BOOKNEST_CORS_ORIGINS` | да | JSON-список источников; при работе через Nginx клиент и API на одном источнике |
| `BOOKNEST_ACCESS_TOKEN_MINUTES`, `BOOKNEST_REFRESH_TOKEN_DAYS` | нет | сроки жизни токенов (20 мин и 7 дней) |
| `WEB_PORT` | нет | порт на хосте (8080) |
| `WEB_BIND` | нет | адрес публикации порта: `127.0.0.1` (по умолчанию, за внешним Nginx) или `0.0.0.0` |

| Сервис | Образ | Что делает |
|---|---|---|
| `db` | `postgres:16-alpine` | база данных, том `pgdata`, healthcheck `pg_isready` |
| `api` | `api/Dockerfile` | `alembic upgrade head`, затем uvicorn от непривилегированного пользователя; healthcheck `/health` |
| `web` | `web/Dockerfile` (multi-stage: Node → Nginx) | раздаёт сборку, `try_files` для маршрутов SPA, проксирует `/api` в `api:8000` |
| `seed` | `postgres:16-alpine`, профиль `seed` | однократно загружает `db/seed.sql` |

## Тесты

```bash
cd api && ruff check . && ruff format --check . && pytest -q     # нужен доступ к PostgreSQL, база booknest_test создаётся сама
cd web && npm run lint && npm run typecheck && npx vitest run
```

## Отчёты

| Работа | Отчёт |
|---|---|
| ЛР 6–10 | `docs/lab6a.md`, `docs/lab6b.md`, `docs/lab7.md`, `docs/lab8a.md`, `docs/lab8b.md`, `docs/lab9.md`, `docs/lab10.md` |
| ЛР 11 | `docs/lab11.md`, скриншоты — `docs/lab11/` |
| Практики и ДЗ | `docs/practice-*.md`, `docs/homework-*.md` |
| Безопасность | `docs/security-review.md` |
| API | `docs/api-design.md` |

## Лабораторные работы

| ЛР | Тема | Ветка | PR |
|---|---|---|---|
| 1 | Семантический интерфейс (HTML5) | `lab-1/markup` | [#1](https://github.com/magavyanov08/booknest/pull/1) |
| 2 | Адаптивная вёрстка и дизайн-токены | `lab-2/styles` | [#2](https://github.com/magavyanov08/booknest/pull/2) |
| 3 | JavaScript-приложение | `lab-3/js-app` | [#3](https://github.com/magavyanov08/booknest/pull/3) |
| 4 | Интеграция с REST API | `lab-4/api` | [#4](https://github.com/magavyanov08/booknest/pull/4) |
| 5 | React + Vite + TypeScript | `lab-5/react` | [#5](https://github.com/magavyanov08/booknest/pull/5) |
| 6A | Хуки, слой API, Context | `lab-6a/hooks` | [#12](https://github.com/magavyanov08/booknest/pull/12) |
| 6B | Маршрутизация и формы | `lab-6b/router-forms` | [#13](https://github.com/magavyanov08/booknest/pull/13) |
| 7 | REST API на FastAPI | `lab-7/api` | [#15](https://github.com/magavyanov08/booknest/pull/15) |
| 8A | Схема PostgreSQL и SQL | `lab-8a/schema` | [#16](https://github.com/magavyanov08/booknest/pull/16) |
| 8B | SQLAlchemy и Alembic | `lab-8b/orm` | [#17](https://github.com/magavyanov08/booknest/pull/17) |
| 9 | Аутентификация и авторизация | `lab-9/auth` | [#18](https://github.com/magavyanov08/booknest/pull/18) |
| 10 | Full-stack интеграция и тесты | `lab-10/integration` | [#19](https://github.com/magavyanov08/booknest/pull/19) |
| 11 | Docker Compose и CI | `lab-11/docker` | [#20](https://github.com/magavyanov08/booknest/pull/20) |
| 12 | Развёртывание | `lab-12/deploy` | [#21](https://github.com/magavyanov08/booknest/pull/21) (черновик) |

## Лабораторная работа 1 — Семантический интерфейс (HTML5)

Ветка `lab-1/markup`.

Три экрана на чистом HTML без CSS, плюс дополнительный четвёртый экран:

| Файл | Экран |
|---|---|
| `index.html` | Каталог: шапка с навигацией, форма фильтров (поиск, жанр, сортировка, «только доступные»), 6 карточек книг, пагинация |
| `book.html` | Карточка книги: хлебные крошки, обложка в `figure`, характеристики в `dl`, описание, отзывы, форма нового отзыва, «Похожие книги» |
| `loan.html` | Форма выдачи: 9 полей разных типов (`text`, `email`, `tel`, `select`, `date`, `number`, `radio`, `textarea`, `checkbox`) в 4 группах `fieldset` / `legend` |
| `profile.html` | Доп. задание: профиль читателя с таблицей истории выдач |

### Запуск

Открыть `index.html` в браузере или запустить локальный сервер:

```bash
python3 -m http.server 8080
# http://localhost:8080
```

### Самопроверка по критериям

- [x] Ровно один `h1` на страницу, уровни заголовков без пропусков
- [x] Используются `header`, `nav`, `main`, `article`, `section`, `aside`, `footer`, `figure`, `time`, `dl`, `address`, `table` с `caption` и `scope`
- [x] У каждого поля есть `label` (через `for` / `id`) и `name`; нативная валидация: `required`, `min`, `max`, `minlength`, `maxlength`, `pattern`
- [x] `lang="ru"`, `charset`, `viewport`, уникальные `title` и `meta description` на каждой странице
- [x] У всех изображений `alt`, `width`, `height` (декоративные миниатюры в «Похожих книгах» — с пустым `alt`, т. к. текст ссылки рядом)
- [x] Нет инлайн-стилей и атрибутов оформления
- [x] W3C Nu HTML Checker: 0 ошибок — см. [`docs/lab1/w3c-validator.txt`](docs/lab1/w3c-validator.txt)
- [x] Lighthouse Accessibility: 97 / 96 / 96 / 95 — см. скриншоты ниже и полные отчёты в [`docs/lab1/lighthouse/`](docs/lab1/lighthouse/)
- [x] Доп. задание: микроразметка schema.org/Book на карточке книги
- [x] Доп. задание: четвёртый экран «Профиль читателя» с таблицей

### Обоснование спорных решений

- **Фильтры в `aside`, а форма с `role="search"`.** Фильтры — второстепенный по отношению к списку блок; на широком экране в ЛР 2 он станет боковой панелью. `role="search"` сообщает скринридеру, что это область поиска.
- **Карточка книги в каталоге — `article`, а не `div`.** Карточка самодостаточна: её можно вынести на другую страницу, и она останется понятной.
- **Характеристики книги — `dl`, а не таблица.** Это пары «название — значение» для одного объекта, а не табличные данные с несколькими строками и столбцами. История выдач в профиле — наоборот, настоящая таблица.
- **Хлебные крошки — `nav` с `ol`.** Порядок пунктов имеет смысл, текущая страница помечена `aria-current="page"`.
- **Оценка в отзыве — `data value="5"`.** Машиночитаемое значение рядом с текстом для человека.

### Скриншоты Lighthouse

| Каталог | Карточка книги |
|---|---|
| ![](docs/lab1/screenshots/lighthouse-index.png) | ![](docs/lab1/screenshots/lighthouse-book.png) |
| **Форма выдачи** | **Профиль** |
| ![](docs/lab1/screenshots/lighthouse-loan.png) | ![](docs/lab1/screenshots/lighthouse-profile.png) |

Замечание Lighthouse «Touch targets do not have sufficient size» относится к размеру ссылок и кнопок без стилей и будет устранено в ЛР 2 (CSS).

---

## Лабораторная работа 2 — Адаптивная вёрстка и дизайн-токены (CSS3)

Ветка `lab-2/styles`. Структура HTML не менялась, добавлены только классы. Исключение — кнопка ручного переключения темы (доп. задание).

### Структура стилей

| Файл | Содержимое |
|---|---|
| `styles/main.css` | Точка входа: каскадные слои `tokens → base → components → layout` |
| `styles/tokens.css` | 40+ дизайн-токенов: палитра (12), отступы (7), радиусы (3), типографика (8), тени (2), раскладка |
| `styles/base.css` | Сброс, `box-sizing`, типографика, видимый `:focus-visible`, `prefers-reduced-motion` |
| `styles/components.css` | Компоненты по БЭМ: шапка, навигация, кнопки, поля форм, карточка, пагинация, таблица и др. |
| `styles/layout.css` | Раскладка страниц и **все** media queries по ширине (их две) |

### Как выполнены требования

- **Mobile-first.** Всё без media queries — это мобильная версия. Media queries по ширине только две: `48em` (768 px) и `64em` (1024+ px). Ещё две служебные: `prefers-color-scheme` (тема) и `prefers-reduced-motion`.
- **375 px** — одна колонка; **768 px** — фильтры в 3 колонки, карточки в 2, навигация в строку; **1440 px** — боковая панель фильтров (sticky) и сетка карточек 3 в ряд.
- **Шапка** — Flexbox с `flex-wrap`, корректно переносится на узком экране.
- **Каталог** — Grid `repeat(auto-fit, minmax(min(100%, 15rem), 1fr))`: число колонок подбирается без media queries. Карточки в ряду равной высоты, кнопка прижата к низу через `margin-top: auto`.
- **Футер прижат к низу** — `body` это flex-колонка с `min-height: 100dvh`, у `main` `flex: 1`.
- **Тёмная тема без дублирования правил.** Каждый цветовой токен задан через `light-dark()`, а тема переключается одним правилом `@media (prefers-color-scheme: dark)`, которое переопределяет только `color-scheme` в `:root`. Компоненты используют только токены, поэтому для тёмной темы не написано ни одного дополнительного правила компонента.
- **Фокус** виден у всех интерактивных элементов (`:focus-visible`, токен `--focus-ring`). Ошибки полей подсвечиваются через `:user-invalid`, то есть только после взаимодействия с полем.
- **Запреты соблюдены:** нет `!important`, нет селекторов по id, нет фиксированной ширины контейнеров (центрирование через `padding-inline: max(...)`), отступы между соседями только через `gap`. Проверено stylelint (конфиг `.stylelintrc.json`: `declaration-no-important`, `selector-max-id: 0`).
- **Нет горизонтальной прокрутки на 320 px** — проверено автоматически на всех четырёх страницах в обеих темах. Таблица истории выдач на узком экране перестраивается в карточки.

### Результаты проверок

- Lighthouse: Performance **99**, Accessibility **100**, Best Practices **100**, SEO **100** (каталог и карточка книги) — отчёты в [`docs/lab2/lighthouse/`](docs/lab2/lighthouse/).
- W3C HTML Validator: 0 ошибок; stylelint: 0 ошибок.

### Доп. задания

- [x] Ручной переключатель темы с сохранением выбора в `localStorage` (`js/theme.js`). Без JavaScript кнопка скрыта, тема следует системе.

### Скриншоты (каталог: 3 ширины × 2 темы)

| | Светлая | Тёмная |
|---|---|---|
| 375 px | ![](docs/lab2/screenshots/index-375-light.png) | ![](docs/lab2/screenshots/index-375-dark.png) |
| 768 px | ![](docs/lab2/screenshots/index-768-light.png) | ![](docs/lab2/screenshots/index-768-dark.png) |
| 1440 px | ![](docs/lab2/screenshots/index-1440-light.png) | ![](docs/lab2/screenshots/index-1440-dark.png) |

Скриншоты остальных страниц (карточка книги, форма выдачи, профиль) — в [`docs/lab2/screenshots/`](docs/lab2/screenshots/).

---

## Лабораторная работа 3 — JavaScript-приложение: каталог с фильтрами

Ветка `lab-3/js-app`. Каталог на чистом JavaScript (ES-модули), без сервера: 40 книг в локальном модуле.

### Структура

| Файл | Ответственность |
|---|---|
| `js/data/books.js` | Данные: 40 книг, 5 жанров, поля `id, title, author, year, genre, rating, available` |
| `js/lib/books.js` | Чистые функции: поиск, фильтрация, сортировка, работа со списком, подсветка, проверка данных, `location.hash`. Не обращаются к DOM и не мутируют аргументы |
| `js/ui/render.js` | Единственная функция `render(state, view)` — интерфейс полностью строится из состояния |
| `js/storage.js` | Чтение и запись `localStorage` с защитой `try/catch` |
| `js/main.js` | Единственный объект `state`, обработчики событий, сохранение |
| `tests/books.test.js` | 9 тестов чистых функций (`npm test`) |

### Поток данных

Событие (ввод в форме или клик) → `update(patch)` создаёт новый `state` → `render(state)` перерисовывает интерфейс → состояние сохраняется в `localStorage` и `location.hash`.

### Как выполнены требования

- **Поиск** по названию и автору, без учёта регистра, «ё» = «е», мгновенно на событие `input`.
- **Фильтр по жанру, «только доступные», сортировка** по названию (А–Я), году (новые сначала) и рейтингу — работают в любой комбинации.
- **Счётчик** найденных книг и **пустое состояние** с подсказкой и кнопкой сброса.
- **«Хочу прочитать»** на каждой карточке с `aria-pressed`; **«Мой список»** со счётчиком в шапке и удалением.
- **Сброс фильтров** возвращает интерфейс в начальное состояние (кнопка в форме и в пустом состоянии).
- **Сохранение** списка и фильтров в `localStorage`; испорченные данные не ломают приложение — проверено записью `{broken json`.
- **Одно событие на форме** (`input`), `submit` отменяется через `preventDefault`.
- **Клики по карточкам** обрабатываются только делегированием (`event.target.closest('[data-action]')`).
- **Пользовательский ввод** выводится только через `textContent` и `createElement`; `innerHTML` не используется нигде.
- **ESLint** без замечаний (`npm run lint`); для `js/lib/` дополнительно запрещены мутация аргументов и обращение к `document`, `window`, `localStorage`. Консоль браузера без ошибок и предупреждений.

### Доп. задания

- [x] Подсветка совпадений поиска через `<mark>` без `innerHTML`
- [x] Экспорт списка в JSON-файл и импорт обратно
- [x] Синхронизация фильтров с `location.hash` — ссылку с фильтрами можно переслать, например `index.html#q=агата&genre=detective`

### Запуск и проверка

```bash
python3 -m http.server 8080   # http://localhost:8080
npm install
npm run lint
npm test
```

Lighthouse: Performance **99**, Accessibility **100**, Best Practices **100**, SEO **100** — [`docs/lab3/lighthouse/`](docs/lab3/lighthouse/).

### Скриншоты

| | |
|---|---|
| Каталог ![](docs/lab3/screenshots/01-catalog.png) | Поиск с подсветкой ![](docs/lab3/screenshots/02-search-highlight.png) |
| Фильтры в комбинации ![](docs/lab3/screenshots/03-filters-combined.png) | Пустое состояние ![](docs/lab3/screenshots/04-empty-state.png) |
| «Мой список» ![](docs/lab3/screenshots/05-wishlist.png) | После перезагрузки ![](docs/lab3/screenshots/06-after-reload.png) |
| Мобильная версия, тёмная тема ![](docs/lab3/screenshots/07-mobile-dark.png) | Lighthouse ![](docs/lab3/screenshots/08-lighthouse.png) |

---

## Лабораторная работа 4 — Интеграция с внешним REST API

Ветка `lab-4/api`. Локальные данные заменены на публичный API [Open Library](https://openlibrary.org/developers/api).

### Структура

| Файл | Ответственность |
|---|---|
| `js/api/client.js` | Базовый URL в одном месте, сборка query через `URLSearchParams`, проверка `response.ok`, класс `ApiError` с полем `status`, повтор при 5xx, кэш на 60 с |
| `js/api/books.js` | `searchBooks()` и `getBookDetails()`; независимые запросы — через `Promise.all` |
| `js/lib/books.js` | Чистые функции: преобразование ответов API, параметры запроса, пагинация, тексты ошибок |
| `js/lib/wishlist.js` | Чистые функции списка «Хочу прочитать» |
| `js/lib/debounce.js` | Задержка поиска |
| `js/main.js` | Каталог: состояние, поиск с debounce и отменой, пагинация |
| `js/details.js`, `details.html` | Страница книги: отдельный запрос по идентификатору, обработка 404 |
| `docs/lab4/api-collection.json` | Коллекция запросов для Postman / Thunder Client (7 запросов) |

### Как выполнены требования

- **Debounce 350 мс** и минимальная длина запроса 3 символа: на 6 нажатий клавиш уходит 1 запрос.
- **Четыре взаимоисключающих состояния** `loading`, `success`, `empty`, `error`: на экране всегда ровно одно, переключение в одной функции `showOnly()`.
- **Разные сообщения** для отсутствия сети, 4xx и 5xx; кнопка «Повторить» в состоянии ошибки.
- **Пагинация по 20**, кнопки блокируются на первой и последней странице.
- **Отмена устаревших запросов** через `AbortController`: при быстром вводе прежние запросы получают статус `canceled` в DevTools → Network. `AbortError` не считается ошибкой интерфейса.
- **Индикатор загрузки снимается в `finally`**, поэтому он не «зависает» даже при ошибке.
- **Страница деталей** `details.html?id=OL27482W`: запросы описания и рейтинга идут параллельно (`Promise.all`), имена авторов — тоже параллельно (`Promise.allSettled`). Несуществующий id показывает «Книга не найдена».
- **Список желаемого** остаётся в `localStorage` и хранит краткие данные книги, поэтому работает и без сети.
- **`fetch` вызывается только в `js/api/`**: это проверяет правило ESLint `no-restricted-globals`.

### Почему `fetch` не выбрасывает исключение при 404

`fetch` отклоняет промис только когда ответа нет вообще: нет сети, DNS, CORS, отмена. Ответ 404 или 500 — это полноценный HTTP-ответ, поэтому промис выполняется успешно, а признак ошибки лежит в `response.ok === false` и `response.status`. Поэтому в `client.js` после каждого запроса проверяется `response.ok`, и при ошибке выбрасывается `ApiError` с кодом.

### Доп. задания

- [x] Один автоматический повтор при 5xx с задержкой 800 мс
- [x] Кэш ответов на 60 секунд в `Map` по URL запроса
- [x] Обогащение данных параллельными запросами (рейтинг, авторы) с корректной работой при частичном сбое: если рейтинг не загрузился, страница всё равно показывается с пометкой

### Как проверялись состояния

Сценарии прогнаны автоматически в Chrome (Playwright). Ответы Open Library подменялись локальным сервером с теми же данными, что отдаёт настоящий API (снимок реального ответа — `tests/fixtures/search-tolkien.json`). Сеть замедлялась и отключалась средствами Chrome DevTools Protocol, как в DevTools → Network → Throttling.

| Режим | Результат | Скриншот |
|---|---|---|
| Обычная сеть | `success`, «Найдено: 2 146 книг», страница 1 из 108, «Назад» заблокирована | `01-success.png` |
| Slow 4G (задержка 2 с) | `loading` со скелетонами; при быстром вводе 2 запроса отменены (`net::ERR_ABORTED`) | `02-loading-slow4g.png` |
| Нет результатов | `empty`, «Ничего не найдено» | `03-empty.png` |
| Ошибка сервера 500 | `error`, «Сервер Open Library недоступен (код 500)», 2 запроса: исходный и автоповтор | `04-error-5xx.png` |
| Offline | `error`, «Нет подключения к интернету»; после «Повторить» в сети — `success` | `05-offline.png` |
| Заведомо неверный URL (`index.html?api=broken`) | `error`, «Не найдено (код 404)» | `06-broken-url-404.png` |
| Детали книги | описание, автор, рейтинг, темы | `07-details.png` |
| Несуществующая книга | «Книга не найдена», без кнопки «Повторить» | `08-details-404.png` |

Скриншоты — в [`docs/lab4/screenshots/`](docs/lab4/screenshots/).

### Проверка на настоящем API

Приложение опубликовано через GitHub Pages: **https://magavyanov08.github.io/booknest/**. Там оно работает с настоящим Open Library, с реальными обложками. Скриншоты сняты на опубликованной версии:

| Режим | Скриншот |
|---|---|
| Обычная сеть: поиск «tolkien», 2 146 книг | `live-01-success.png` |
| Страница книги The Hobbit: описание, автор и рейтинг из трёх параллельных запросов | `live-02-details.png` |
| Заведомо неверный URL: https://magavyanov08.github.io/booknest/?api=broken | `live-03-broken-url-404.png` |
| Нет результатов | `live-04-empty.png` |

### Запуск

```bash
python3 -m http.server 8080   # http://localhost:8080
npm run lint && npm test      # ESLint и 10 тестов
```

---

## Лабораторная работа 5 — React + Vite + TypeScript

Ветка `lab-5/react`. Каталог из ЛР 4 перенесён на React 19 + Vite + TypeScript в папку [`web/`](web/). Стили ЛР 2 переиспользованы без переписывания (`web/src/styles/`).

### Запуск

```bash
cd web
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build
npm run lint       # ESLint: typescript-eslint (strictTypeChecked) + react-hooks
npm test           # Vitest, 9 тестов
```

### Структура

```
web/src/
  types.ts            типы предметной области (union-типы для сортировки, жанров, состояний)
  api/                client.ts, books.ts — слой API из ЛР 4 на TypeScript
  lib/                чистые функции: books.ts, wishlist.ts, format.ts (+ тесты)
  hooks/              useBookSearch, useBookDetails, useDebouncedValue, useStoredState, useTheme, useOnline, useHashSync, useModalDialog
  components/         17 компонентов, каждый короче 150 строк
  App.tsx             корень: состояние фильтров, списка и открытой книги
```

Схема дерева компонентов с владельцами состояния — [`docs/lab5/components.md`](docs/lab5/components.md), снятое дерево — [`docs/lab5/react-tree.txt`](docs/lab5/react-tree.txt).

### Паритет с ЛР 4

| Функция ЛР 4 | В React |
|---|---|
| Поиск с debounce 350 мс, минимум 3 символа | `useDebouncedValue` + `useBookSearch` |
| Отмена устаревших запросов | `AbortController` в очистке эффекта |
| 4 состояния: loading / success / empty / error | `SearchState` — размеченное объединение, на экране всегда одно |
| Разные сообщения для сети, 4xx, 5xx, «Повторить» | `ErrorBox` + `describeError` |
| Жанр, сортировка, пагинация по 20 с блокировкой кнопок | `FiltersPanel`, `Pagination` |
| Детали книги с обработкой 404 | `BookDetailsDialog` в модальном окне |
| Список желаемого в `localStorage` | `useStoredState` + иммутабельные `toggleBook` / `removeBook` |
| Фильтры в `location.hash` | `useHashSync` |

### Как выполнены требования

- **17 компонентов**, из них **16 презентационных** (без своего состояния).
- **Переиспользуемые элементы** `Button`, `Badge`, `Spinner`, `EmptyState`, `ErrorBox` применены минимум дважды каждый (таблица в `components.md`).
- **Строгая типизация.** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`; все props описаны через `interface`; перечислимые значения — union-типы. `npm run build` проходит без ошибок.
- **Запреты.** Нет `any` (правило `no-explicit-any`), нет `key={index}` (правило `no-restricted-syntax`), нет мутаций состояния, в `components/` запрещены `document`, `fetch`, `localStorage` (правило ESLint).
- **Производные данные** (множество id списка, число страниц, счётчики) вычисляются при рендере, а не хранятся в состоянии.
- **ESLint** с `typescript-eslint` (strictTypeChecked) и `eslint-plugin-react-hooks` — 0 замечаний.

### Доп. задания

- [x] `Modal` на `<dialog>`: закрытие по Escape и по клику на фон, возврат фокуса на кнопку, открывшую окно
- [x] Переключатель темы на React с сохранением выбора
- [x] Строгий `tsconfig` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) без ошибок типов

### Проверка

Сценарии прогнаны в Chrome на production-сборке (ответы Open Library подменялись тем же локальным сервером, что и в ЛР 4): загрузка всех 4 состояний, debounce (6 нажатий → 1 запрос), отмена 2 устаревших запросов, пагинация, сброс страницы при смене жанра, список желаемого после перезагрузки, испорченный `localStorage`, модальное окно (Escape и возврат фокуса), тёмная тема, отсутствие горизонтальной прокрутки на 375 px. Консоль без ошибок.

| | |
|---|---|
| Дерево компонентов ![](docs/lab5/screenshots/00-component-tree.png) | Каталог ![](docs/lab5/screenshots/01-catalog.png) |
| Загрузка ![](docs/lab5/screenshots/02-loading.png) | Пустой результат ![](docs/lab5/screenshots/03-empty.png) |
| Ошибка 500 ![](docs/lab5/screenshots/04-error.png) | Окно книги ![](docs/lab5/screenshots/05-modal.png) |
| Тёмная тема ![](docs/lab5/screenshots/06-dark.png) | Мобильная версия ![](docs/lab5/screenshots/07-mobile.png) |

## Лабораторная работа 6A — Собственные хуки, слой API и Context

Ветка `lab-6a/hooks`, отчёт — `docs/lab6a.md`.

- Каталог работает с собственным API; запросы только в `shared/api`, компоненты `fetch` не вызывают (проверяет ESLint).
- Хуки `useFetch<T>` (отмена запроса в функции очистки), `useBooks`, `useBook`, `useAuthors`, `useDebounce`.
- `ThemeContext` и `AuthContext`; список желаемого — внешнее хранилище на `useSyncExternalStore`.
- Структура `app / pages / features / shared` с правилами направления зависимостей.
- Гонка запросов: 4 быстрые смены жанра → 3 запроса отменены, на экране последний жанр.

| | |
|---|---|
| Каталог ![](docs/lab6/a-catalog.png) | Детали книги ![](docs/lab6/a-details-modal.png) |

## Лабораторная работа 6B — Маршрутизация, формы с Zod и серверные ошибки

Ветка `lab-6b/router-forms`, отчёт — `docs/lab6b.md` (14 сценариев).

- Маршруты `/books`, `/books/:bookId`, `/books/new`, `/books/:bookId/edit`, `/wishlist`, `/login`, `*` с общим layout; `RequireAuth` для форм.
- Фильтры, поиск и страница каталога — в адресе (`useSearchParams`).
- Форма книги на Zod + React Hook Form: 9 полей, межполевое правило «доступно ≤ всего», 422 — на полях, 409 — на ISBN.
- Защита от потери изменений (`useBlocker`), ленивая загрузка: стартовый бандл 470,6 → 338,8 кБ.

| | |
|---|---|
| Фильтры в адресе ![](docs/lab6/b-01-url-state.png) | Межполевое правило ![](docs/lab6/b-06-cross-field.png) |
| 422 на полях ![](docs/lab6/b-08-server-422.png) | 409 на ISBN ![](docs/lab6/b-09-server-409.png) |

## Лабораторная работа 7 — REST API на FastAPI

Ветка `lab-7/api`, отчёт — `docs/lab7.md`, спецификация — `docs/api-design.md`.

- CRUD книг и авторов в `/api/v1`, `GET /authors/{id}/books`, `GET /health`.
- Список с фильтрами, сортировкой по нескольким полям и пагинацией, конверт `{items, total, page, size}`.
- Схемы `Create / Update / Read`, валидаторы ISBN, года и «доступно ≤ всего»; единый формат ошибок.
- Коды: 201, 409 на дубликат ISBN, 422, 200, 204, 404.

| | |
|---|---|
| Swagger UI ![](docs/lab7/00-swagger.png) | Дубликат ISBN — 409 ![](docs/lab7/02-duplicate-409.png) |

## Лабораторная работа 8A — Схема PostgreSQL, запросы и индексы

Ветка `lab-8a/schema`, отчёт — `docs/lab8a.md`, описание схемы — `db/README.md`.

- 7 таблиц в 3NF, связи 1:N, M:N и 1:1, 40 ограничений, `ON DELETE` обоснован для каждого ключа.
- Демо-данные: 5 авторов, 30 книг, 5 жанров, 10 пользователей, 20 выдач; 12 запросов с выводом.
- Индексы на 100 тыс. книг: каталог 19,5 → 0,17 мс, поиск по названию (GIN `pg_trgm`) 94,2 → 2,1 мс.

| | |
|---|---|
| ER-диаграмма ![](https://github.com/magavyanov08/booknest/blob/lab-8a/schema/docs/lab8a/er-diagram.png?raw=true) | Планы после индексов ![](https://github.com/magavyanov08/booknest/blob/lab-8a/schema/docs/lab8a/plans-after.png?raw=true) |

## Лабораторная работа 8B — SQLAlchemy, Alembic и API на PostgreSQL

Ветка `lab-8b/orm`, отчёт — `docs/lab8b.md`.

- Модели для всех 7 таблиц, имена ограничений совпадают со схемой 8A; миграции Alembic `0001`–`0003`, `create_all()` не используется.
- Слои `routers → services → repositories`, сессия — зависимость на запрос.
- N+1: 31 → 5 SQL-запросов через `selectinload`; ленивые загрузки запрещены `lazy="raise_on_sql"`.
- Выдача с `SELECT … FOR UPDATE`: 10 одновременных запросов на последний экземпляр → 1×201 и 9×409.

| | |
|---|---|
| Журнал N+1 ![](https://github.com/magavyanov08/booknest/blob/lab-8b/orm/docs/lab8/n-plus-one.png?raw=true) | Параллельные выдачи ![](https://github.com/magavyanov08/booknest/blob/lab-8b/orm/docs/lab8/concurrent-loans.png?raw=true) |

## Лабораторная работа 9 — Аутентификация и авторизация на JWT

Ветка `lab-9/auth`, отчёт — `docs/lab9.md`, аудит — `docs/security-review.md` (15 пунктов).

- Регистрация, вход (OAuth2 password flow), обновление токенов, `/auth/me`; bcrypt, JWT HS256, access 20 мин, refresh 7 дней.
- Роли `member` и `librarian`, зависимости `get_current_user`, `require_role`, `get_owned_loan` (чужая выдача → 404).
- Клиент: вход и регистрация, обновление токена при 401, интерфейс по роли.

| Операция | гость | member | librarian |
|---|---|---|---|
| `POST /books` | 401 | 403 | 201 |
| `POST /loans` (на себя) | 401 | 201 | 422 |
| `GET /loans/{чужая}` | 401 | 404 | 200 |

| | |
|---|---|
| Читатель: нет доступа ![](docs/lab9/05-member-403.png) | Выдачи библиотекаря ![](docs/lab9/07-librarian-loans.png) |

## Лабораторная работа 10 — Full-stack интеграция и тестирование

Ветка `lab-10/integration`, отчёт — `docs/lab10.md`, видео — `docs/lab10/e2e-scenario.webm`.

- Клиент работает только с собственным API; конфигурация только из окружения.
- Единый формат ошибки `{code, message, details, request_id}` и заголовок `X-Request-ID`.
- Тесты: 40 pytest на отдельной базе, 19 Vitest; проект поднят по README в пустом каталоге.

| | |
|---|---|
| Каталог ![](docs/lab10/01-catalog.png) | API недоступен: код запроса ![](docs/lab10/03-backend-down.png) |

## Лабораторная работа 11 — Docker Compose и CI

Ветка `lab-11/docker`, отчёт — `docs/lab11.md`, запуск — раздел «Запуск в Docker» выше.

- `db`, `api`, `web` и разовый `seed`; healthcheck у всех сервисов, том `pgdata`, процессы не от root.
- CI на каждый PR: ruff и pytest, ESLint, TypeScript, Vitest и сборка клиента, затем запуск Compose с нуля и проверки через Nginx.
- Образы: `booknest-web` — 74,4 МБ, `booknest-api` — 300 МБ; данные сохраняются после `down`/`up`.

| | |
|---|---|
| `docker compose ps` ![](docs/lab11/01-compose-ps.png) | Данные после перезапуска ![](docs/lab11/04b-data-after.png) |


## Лабораторная работа 12 — Развёртывание (в работе)

Ветка `lab-12/deploy`, черновой PR [#21](https://github.com/magavyanov08/booknest/pull/21), инструкция — [`docs/deployment.md`](docs/deployment.md).

**Готово:**

- Runbook: подготовка сервера (вход по SSH-ключу, запрет входа root по паролю, firewall 22/80/443, Docker), переменные окружения, первый запуск, сертификат certbot, обновление, резервное копирование и восстановление, журналы, «первые три команды, если приложение недоступно».
- `deploy/nginx/booknest.conf` — сайт Nginx на сервере: перенаправление HTTP → HTTPS, сертификат Let's Encrypt, проксирование на контейнер `web` (`127.0.0.1:8080`).
- `deploy/backup.sh` — ежедневный `pg_dump` с хранением 14 дней; `deploy/restore-check.sh` — восстановление в отдельную базу и сверка числа строк.
- Команда `create-demo-users` и `deploy/create-users.sh` — учётные записи читателя и библиотекаря для проверяющего; пароли задаются переменными окружения на сервере.

**Не выполнено:** сервера и домена пока нет, поэтому приложение не развёрнуто, публичного адреса и тестовых учётных записей ещё нет. Когда сервер появится, развёртывание займёт шаги из `docs/deployment.md`; адрес, учётные записи и скриншоты будут добавлены сюда и в `docs/lab12/`.
