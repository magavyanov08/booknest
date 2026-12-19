# Практика 2. Семантическая разметка карточки книги и аудит доступности

Файл [`book.html`](../book.html). Основная разметка сделана в ЛР 1 (каркас `header`, `nav`, `main`, `article`, `aside`, `footer`, единственный `h1`, обложка с содержательным `alt`, характеристики через `dl`, отзывы как `article`, хлебные крошки с `aria-current`). В этой работе доведены пункты, которые в ЛР 1 были сделаны иначе, чем требует практика.

## Что изменено

| Требование практики | Было | Стало |
|---|---|---|
| Оценка в форме отзыва — `input[type=radio]` в `fieldset` с `legend` | выпадающий список `select` | 5 переключателей в `fieldset` «Оценка», `required` на группе |
| Текст отзыва — `textarea` с ограничением | `maxlength="2000"` без подсказки | `minlength="20"`, `maxlength="1000"` и подсказка, связанная через `aria-describedby` |
| «Похожие книги» — 4 карточки как список статей | 3 ссылки в списке | 4 элемента `li > article` с заголовком `h3`, автором и годом в `time` |

![Форма отзыва](practice-2/review-form.png) ![Похожие книги](practice-2/similar.png)

## Проверки

| Проверка | Результат |
|---|---|
| W3C Nu Html Checker | 0 ошибок и предупреждений |
| Lighthouse Accessibility | **100** |
| `h1` и иерархия | один `h1`, `h2` → `h3` без пропусков |
| Порядок фокуса клавишей Tab | меню → переключатель темы → хлебные крошки → «Оформить выдачу» → заголовок отзыва → группа оценки (одна остановка Tab, выбор стрелками) → текст отзыва → «Опубликовать» → 4 похожие книги → ссылка в подвале. Недостижимых элементов нет |

## Challenge: три нарушения доступности на крупных сайтах

Найдены 19 декабря 2026 г. в браузере на основе Chromium; нарушения обведены красной рамкой.

### 1. Кнопки, недоступные с клавиатуры — kolesa.kz

![kolesa.kz: вкладки](practice-2/a11y-1-kolesa-tabs.png)

Вкладки «Легковые», «Новые авто», «Дилеры», «Мототехника», «Водный транспорт» над поиском — это `span` с обработчиком клика (`tabIndex = -1`, роли нет). Клавишей Tab до них не дойти, а скринридер не сообщит, что это вкладки.

```html
<span class="action-link" data-alias="cars/new" title="Новые авто">Новые авто</span>
```

Исправление: настоящие вкладки на кнопках.

```html
<div role="tablist" aria-label="Тип транспорта">
  <button type="button" role="tab" aria-selected="true" data-alias="cars">Легковые</button>
  <button type="button" role="tab" aria-selected="false" data-alias="cars/new">Новые авто</button>
</div>
```

### 2. Изображения без `alt` — kolesa.kz

![kolesa.kz: новости](practice-2/a11y-2-kolesa-images.png)

У превью новостей и статей нет атрибута `alt` (5 изображений на главной). Картинка внутри ссылки, поэтому скринридер зачитает вместо названия ссылки имя файла вида «c82674c12738e8…-230x160.jpg».

```html
<a href="/content/news/novyj-mitsubishi-pajero-…/" class="reader__records-primary-link">
  <img src="…/c82674c12738e8d83e595a095b305a78488c6c98-230x160.jpg">
</a>
```

Исправление: рядом уже есть текстовая ссылка с заголовком новости, поэтому картинка декоративная — пустой `alt`, и ссылку-дубль убираем из порядка фокуса.

```html
<a href="/content/news/novyj-mitsubishi-pajero-…/" tabindex="-1" aria-hidden="true">
  <img src="…-230x160.jpg" alt="" width="230" height="160">
</a>
```

### 3. Поле без `label` — olx.kz

![olx.kz: поиск](practice-2/a11y-3-olx-search.png)

Главное поле поиска не имеет ни `label`, ни `aria-label`, ни `aria-labelledby` — только `placeholder="Что ищете?"`. Плейсхолдер исчезает при вводе и не всеми скринридерами читается как имя поля.

```html
<input id="search" role="combobox" placeholder="Что ищете?" type="text">
```

Исправление:

```html
<label for="search" class="visually-hidden">Поиск по объявлениям</label>
<input id="search" role="combobox" placeholder="Что ищете?" type="search">
```
