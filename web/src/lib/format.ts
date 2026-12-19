const pluralRules = new Intl.PluralRules('ru');
const numberFormat = new Intl.NumberFormat('ru-RU');

const BOOK_FORMS: Record<Intl.LDMLPluralRule, string> = {
  zero: 'книг',
  one: 'книга',
  two: 'книги',
  few: 'книги',
  many: 'книг',
  other: 'книги',
};

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function pluralBooks(count: number): string {
  return `${formatNumber(count)} ${BOOK_FORMS[pluralRules.select(count)]}`;
}

export function coverUrl(coverId: number, size: 'S' | 'M' | 'L' = 'M'): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}
