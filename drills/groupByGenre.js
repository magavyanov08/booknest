export function groupByGenre(books) {
  return books.reduce((groups, book) => ({
    ...groups,
    [book.genre]: [...(groups[book.genre] ?? []), book],
  }), {});
}
