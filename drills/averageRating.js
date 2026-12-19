export function averageRating(books) {
  const rated = books.filter((book) => typeof book.rating === 'number' && Number.isFinite(book.rating));
  if (rated.length === 0) return null;
  const sum = rated.reduce((total, book) => total + book.rating, 0);
  return Math.round((sum / rated.length) * 100) / 100;
}
