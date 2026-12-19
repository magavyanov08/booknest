export function topN(books, n, key = 'rating') {
  if (!Number.isInteger(n) || n <= 0) return [];
  return [...books]
    .filter((book) => typeof book[key] === 'number')
    .sort((a, b) => b[key] - a[key] || String(a.title).localeCompare(String(b.title), 'ru'))
    .slice(0, n);
}
