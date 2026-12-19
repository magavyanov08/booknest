export function paginate(items, page, size) {
  const pageSize = Number.isInteger(size) && size > 0 ? size : 20;
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, Number.isInteger(page) ? page : 1), pages);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pages,
    hasPrev: current > 1,
    hasNext: current < pages,
  };
}
