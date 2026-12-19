# Неделя 1. Жизненный цикл HTTP-запроса

Практика 1 и домашнее задание к лекции 1. Учебная страница — опубликованная страница BookNest **https://magavyanov08.github.io/booknest/book.html** (GitHub Pages). Самостоятельная часть и challenge выполнены на **https://openlibrary.org/**.

Замеры сняты в браузере Chromium 156 (встроенный браузер приложения Claude на macOS) через Navigation Timing и Resource Timing API — это те же данные, что показывает вкладка DevTools → Network. Режимы Slow 4G и Offline воспроизведены в Chrome через Chrome DevTools Protocol (та же функция, что Throttling в DevTools) на локальной копии этой же страницы.

## 1. Окружение

| Команда | Назначение |
|---|---|
| `git --version` | Git для истории изменений и Pull Request'ов |
| `node -v` | Node.js для ESLint, тестов и сборки Vite |
| `python3 --version` | Python 3.12 для FastAPI (с недели 9) |

`user.name` и `user.email` настроены в репозитории (`magavyanov08`, `magavyanov08@gmail.com`), работы сдаются Pull Request'ами из отдельных веток.

## 2. Сводка по странице (вкладка Network)

| Показатель | Значение |
|---|---|
| Число запросов | 11: документ + 1 скрипт + 5 файлов стилей + 4 изображения |
| Передано по сети | 12,1 КБ (после сжатия gzip), распаковано 28,8 КБ |
| Протокол | HTTP/2 |
| Время до первого байта документа (TTFB) | 370 мс |
| DOMContentLoaded | 818 мс |
| load | 852 мс |

| Ресурс | Тип | Код | Передано, байт |
|---|---|---|---|
| `book.html` | document | 200 | 2 909 |
| `styles/main.css` | stylesheet | 200 | 541 |
| `js/theme.js` | script | 200 | 795 |
| `assets/covers/master.svg` | image | 200 | 568 |
| `assets/covers/idiot.svg` | image | 200 | 549 |
| `assets/covers/prestuplenie.svg` | image | 200 | 573 |
| `assets/covers/fahrenheit.svg` | image | 200 | 569 |
| `styles/tokens.css` | stylesheet | 200 | 1 093 |
| `styles/base.css` | stylesheet | 200 | 806 |
| `styles/layout.css` | stylesheet | 200 | 1 095 |
| `styles/components.css` | stylesheet | 200 | 2 621 |

![Waterfall](week1/waterfall-normal.png)

**Фазы первого запроса (документа):** DNS — 1,4 мс (имя уже было в кэше ОС), TCP — 81 мс, TLS-рукопожатие — 87 мс, ожидание ответа сервера (TTFB от отправки запроса) — 194 мс, загрузка тела — 3,5 мс. Стили, скрипт и обложки запрашиваются параллельно по тому же HTTP/2-соединению сразу после получения HTML. Четыре файла `tokens/base/layout/components.css` стартуют позже, на 584 мс: браузер узнаёт о них только после загрузки `main.css`, где они подключены через `@import` — это видимая в waterfall цепочка зависимостей.

## 3. Заголовки запроса документа

Получены со стороны сервера (эхо-сервис httpbin.org возвращает ровно те заголовки, которые прислал браузер при переходе по ссылке).

| Заголовок | Значение | Назначение |
|---|---|---|
| `Accept` | `text/html,application/xhtml+xml,…,*/*;q=0.8` | Какие форматы ответа понимает клиент и в каком порядке предпочтения (`q`) |
| `Accept-Encoding` | `gzip, deflate, br, zstd` | Какими алгоритмами сервер может сжать ответ |
| `Accept-Language` | `ru` | Предпочитаемый язык содержимого — сервер может выбрать локализацию |
| `User-Agent` | `Mozilla/5.0 (Macintosh…) Chrome/156…` | Кто делает запрос: браузер, ОС, версия |
| `Sec-Fetch-Mode` / `Sec-Fetch-Dest` | `navigate` / `document` | Метаданные Fetch: это переход на страницу, а не фоновый запрос; сервер может отклонять подозрительные запросы |
| `Upgrade-Insecure-Requests` | `1` | Клиент просит по возможности перевести его на HTTPS |

## 4. Заголовки ответа документа

| Заголовок | Значение | Назначение |
|---|---|---|
| `Content-Type` | `text/html; charset=utf-8` | Тип содержимого и кодировка — браузер разбирает ответ как HTML в UTF-8 |
| `Content-Encoding` | `gzip` | Тело сжато: 7 400 байт HTML переданы как 2 609 |
| `Cache-Control` | `max-age=600` | Ответ можно брать из кэша 10 минут без обращения к серверу |
| `ETag` | `W/"6b26a879-1ce8"` | Версия файла: при повторном запросе браузер пришлёт `If-None-Match` и получит `304 Not Modified` без тела |
| `Last-Modified` | `Sat, 19 Dec 2026 15:53:29 GMT` | Дата изменения файла, альтернатива `ETag` для условных запросов |
| `Strict-Transport-Security` | `max-age=31556952` | HSTS: год заходить на сайт только по HTTPS |
| `Vary` | `Accept-Encoding` | Кэши должны хранить отдельные версии ответа для разных способов сжатия |
| `X-Cache` | `HIT` | Ответ отдан из кэша CDN (Fastly, узел во Франкфурте), а не с исходного сервера |
| `Server` | `GitHub.com` | Программа, отдавшая ответ |

Итого объяснено 15 заголовков (6 запроса и 9 ответа).

## 5. Сравнение с запросом без браузера

Вместо `curl -i` тот же адрес запрошен программно через `fetch` (без навигации, с `cache: 'no-store'`). Код ответа тот же — **200**, набор заголовков ответа совпадает. Отличия от навигации браузера:

- запрос не является переходом: `Sec-Fetch-Mode` — `cors`, а не `navigate`, нет `Upgrade-Insecure-Requests`;
- `Accept` — `*/*`, а не список HTML-форматов: программа не говорит серверу, что ждёт страницу;
- браузер после получения HTML делает ещё 10 запросов (стили, скрипт, картинки), а программный запрос получает только сам документ — HTML не разбирается и вложенные ресурсы не загружаются.

## 6. Slow 4G и Offline

| Режим | TTFB документа | load | Поведение |
|---|---|---|---|
| Без ограничений | 10 мс | 117 мс | страница появляется сразу |
| Slow 4G (задержка 562 мс, 1,4 Мбит/с) | 565 мс | 1 857 мс | сначала пустой экран, затем текст без стилей, потом стили и обложки |
| Offline | — | — | `net::ERR_INTERNET_DISCONNECTED`, браузер показывает свою страницу ошибки |

![Slow 4G](week1/waterfall-slow4g.png)

В режиме Slow 4G каждая «ступенька» waterfall удлиняется на задержку сети: документ, затем `main.css` и скрипт, затем четыре файла через `@import` — три последовательных круга по ~560 мс. Отсюда практический вывод: цепочки `@import` в медленной сети заметно задерживают отрисовку; при сборке (с ЛР 5, Vite) стили склеиваются в один файл и цепочка исчезает.

![Offline](week1/offline.png)

## 7. Цепочка редиректов

Переход по адресу `http://magavyanov08.github.io/booknest`:

1. `http://magavyanov08.github.io/booknest` → `https://magavyanov08.github.io/booknest`. В списке запросов нет ни одного ответа сервера на `http`-адрес: браузер заменил схему сам (внутренний редирект 307), потому что сайт раньше прислал заголовок `Strict-Transport-Security` и попал в список HSTS. Без HSTS здесь был бы ответ сервера `301` на HTTPS.
2. `https://magavyanov08.github.io/booknest` → **301 Moved Permanently**, `Location: /booknest/` — GitHub Pages добавляет завершающий слэш, потому что `booknest` — папка.
3. `https://magavyanov08.github.io/booknest/` → **200 OK**, отдаётся `index.html`.

## 8. Самостоятельная часть: openlibrary.org

Главная страница: **106 запросов**, передано **435 КБ**, HTTP/2, документ 13,8 КБ сжатым (100,7 КБ распакованным), TTFB 892 мс, DOMContentLoaded 2 125 мс. Первые 10 запросов:

| № | Метод | Путь | Код | Тип | Передано, байт |
|---|---|---|---|---|---|
| 1 | GET | `/` | 200 | document | 13 760 |
| 2 | GET | `/static/build/js/clientJs.js` | 200 | script | 502 |
| 3 | GET | `/static/build/css/tokens.css` | 200 | stylesheet | 4 997 |
| 4 | GET | `/static/build/css/ol-components.css` | 200 | stylesheet | 3 701 |
| 5 | GET | `/static/build/css/page-home.css` | 200 | stylesheet | 16 127 |
| 6 | GET | `/static/build/i18n/ru.js` | 200 | script | 28 908 |
| 7 | GET | `/static/build/js/matomoSetup.js` | 200 | script | 855 |
| 8 | GET | `/static/images/ia-logo.svg` | 200 | image | 9 721 |
| 9 | GET | `/cdn/archive.org/donate.js` | 200 | script | 4 909 |
| 10 | GET | `/static/images/openlibrary-logo-tighter.svg` | 200 | image | 7 983 |

**Вывод: это SSR (рендеринг на сервере).** Признаки:

1. **Содержимое уже есть в HTML.** Исходный ответ сервера весит 96 КБ и содержит готовые блоки главной страницы (подборки книг, тексты); у SPA ответ — почти пустой `<div id="root">` и большой JS-бандл.
2. **Сервер подстраивает HTML под запрос.** На один и тот же URL `/` приходит разный HTML в зависимости от `Accept-Language` (см. challenge): язык выбирается на сервере до отправки, а не скриптом в браузере.
3. **Скрипты небольшие и вспомогательные.** 11 тегов `<script>`, основной `clientJs.js` — 0,5 КБ: JS добавляет интерактивность к уже готовой странице, а не строит её. Сервер `nginx`, ответ сжат `br`.

Для сравнения учебная страница BookNest (`book.html`) — **статический сайт**: файл отдаётся CDN без изменений (`X-Cache: HIT`, одинаковый `ETag` для всех, `Last-Modified` = время публикации), а каталог `index.html` — статика, которая получает данные из API уже в браузере.

## 9. Схема архитектуры

```mermaid
flowchart LR
  B[Браузер] -- "1. DNS: magavyanov08.github.io" --> D[(DNS)]
  B -- "2. HTTPS, HTTP/2" --> C[CDN Fastly<br/>кэш, узел FRA]
  C -- "промах кэша" --> G[GitHub Pages<br/>статические файлы ветки]
  B -- "3. fetch JSON (каталог)" --> O[Open Library API]
  B -- "4. картинки" --> CV[covers.openlibrary.org]
```

## 10. Challenge: разный ответ на один URL

`https://openlibrary.org/` запрошен трижды с разным заголовком `Accept-Language` (через `fetch` с явным заголовком вместо двух вызовов `curl`):

| `Accept-Language` | `<html lang>` | `<title>` | Размер HTML |
|---|---|---|---|
| `en` | `en` | Welcome to Open Library \| Open Library | 93 384 |
| `ru` | `ru` | Добро пожаловать в Open Library \| Open Library | 96 659 |
| `fr` | `fr` | Bienvenue sur Open Library \| Open Library | 94 366 |

URL один и тот же, а сервер возвращает три разных документа: это согласование содержимого (content negotiation) по языку.
