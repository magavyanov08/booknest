import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import seed from './seed.json' with { type: 'json' };

export const GENRES = ['classic', 'sci-fi', 'fantasy', 'dystopia', 'detective'] as const;
export const SORTS = ['title', '-title', 'year', '-year', 'rating', '-rating'] as const;

type Genre = (typeof GENRES)[number];

interface Author {
  id: number;
  name: string;
}

interface Book {
  id: number;
  title: string;
  isbn: string;
  year: number;
  genre: Genre;
  author_id: number;
  pages: number;
  copies_total: number;
  copies_available: number;
  rating: number | null;
  description: string;
}

interface ValidationIssue {
  type: string;
  loc: (string | number)[];
  msg: string;
}

export interface MockResponse {
  status: number;
  body?: unknown;
}

const BOOK_FIELDS = [
  'title',
  'isbn',
  'year',
  'genre',
  'author_id',
  'pages',
  'copies_total',
  'copies_available',
  'description',
] as const;

type BookField = (typeof BOOK_FIELDS)[number];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

export function isbnChecksumOk(isbn: string): boolean {
  if (!/^\d{13}$/.test(isbn)) return false;
  const digits = Array.from(isbn, Number);
  const sum = digits.slice(0, 12).reduce((acc, digit, index) => acc + digit * (index % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === digits[12];
}

interface Loan {
  id: number;
  book_id: number;
  reader_name: string;
  reader_email: string;
  ticket_number: number;
  issued_at: string;
  due_date: string;
}

const LOAN_FIELDS = ['book_id', 'reader_name', 'reader_email', 'ticket_number', 'issued_at', 'due_date'] as const;
const MAX_LOAN_DAYS = 60;
const DAY_MS = 86_400_000;

export function createStore() {
  const authors = new Map<number, Author>(seed.authors.map((author) => [author.id, { ...author }]));
  const books = new Map<number, Book>(seed.books.map((book) => [book.id, { ...book, genre: book.genre as Genre }]));
  const loans = new Map<number, Loan>();
  let nextId = Math.max(...books.keys()) + 1;
  let nextLoanId = 1;
  return {
    authors,
    books,
    loans,
    nextBookId: () => nextId++,
    nextLoanId: () => nextLoanId++,
  };
}

type Store = ReturnType<typeof createStore>;

const notFound = (what: string): MockResponse => ({
  status: 404,
  body: { detail: `${what} не найден${what === 'Книга' || what === 'Выдача' ? 'а' : ''}` },
});

const invalid = (issues: ValidationIssue[]): MockResponse => ({ status: 422, body: { detail: issues } });

function toRead(store: Store, book: Book) {
  const author = store.authors.get(book.author_id);
  const { author_id: authorId, ...rest } = book;
  return { ...rest, author: { id: authorId, name: author?.name ?? '' } };
}

function validateBook(store: Store, data: Record<string, unknown>, partial: boolean, current?: Book): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (field: string, msg: string, type = 'value_error') => {
    issues.push({ type, loc: ['body', field], msg });
  };

  for (const key of Object.keys(data)) {
    if (!(BOOK_FIELDS as readonly string[]).includes(key)) add(key, 'Лишнее поле', 'extra_forbidden');
  }
  for (const field of BOOK_FIELDS) {
    if (!partial && !(field in data) && field !== 'description') add(field, 'Обязательное поле', 'missing');
  }

  const has = (field: BookField) => field in data;
  const { title, isbn, year, genre, author_id: authorId, pages, copies_total: total, copies_available: available, description } = data;

  if (has('title') && (typeof title !== 'string' || title.trim().length < 1 || title.length > 200)) {
    add('title', 'Название: от 1 до 200 символов');
  }
  if (has('isbn')) {
    if (typeof isbn !== 'string' || !/^\d{13}$/.test(isbn)) add('isbn', 'ISBN должен состоять из 13 цифр');
    else if (!isbnChecksumOk(isbn)) add('isbn', 'Неверная контрольная цифра ISBN');
  }
  const thisYear = new Date().getFullYear();
  if (has('year') && (!isInt(year) || year < 1450 || year > thisYear)) add('year', `Год издания: от 1450 до ${thisYear}`);
  if (has('genre') && !(GENRES as readonly unknown[]).includes(genre)) add('genre', 'Неизвестный жанр');
  if (has('author_id') && (!isInt(authorId) || !store.authors.has(authorId))) add('author_id', 'Автор не найден');
  if (has('pages') && (!isInt(pages) || pages < 1 || pages > 5000)) add('pages', 'Страниц: от 1 до 5000');
  if (has('copies_total') && (!isInt(total) || total < 1 || total > 100)) add('copies_total', 'Экземпляров: от 1 до 100');
  if (has('copies_available') && (!isInt(available) || available < 0)) add('copies_available', 'Доступно: не меньше 0');
  if (has('description') && (typeof description !== 'string' || description.length > 2000)) {
    add('description', 'Описание: не более 2000 символов');
  }

  const finalTotal = has('copies_total') ? total : current?.copies_total;
  const finalAvailable = has('copies_available') ? available : current?.copies_available;
  if (isInt(finalTotal) && isInt(finalAvailable) && finalAvailable > finalTotal) {
    add('copies_available', 'Доступных экземпляров не может быть больше, чем всего');
  }
  return issues;
}

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

function validateLoan(store: Store, data: Record<string, unknown>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (field: string, msg: string, type = 'value_error') => {
    issues.push({ type, loc: ['body', field], msg });
  };
  for (const field of LOAN_FIELDS) if (!(field in data)) add(field, 'Обязательное поле', 'missing');
  const { book_id: bookId, reader_name: name, reader_email: email, ticket_number: ticket, issued_at: issued, due_date: due } = data;
  if ('book_id' in data && (!isInt(bookId) || !store.books.has(bookId))) add('book_id', 'Книга не найдена');
  if ('reader_name' in data && (typeof name !== 'string' || name.trim().length < 2 || name.length > 80)) add('reader_name', 'Имя: от 2 до 80 символов');
  if ('reader_email' in data && (typeof email !== 'string' || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) add('reader_email', 'Некорректный e-mail');
  if ('ticket_number' in data && (!isInt(ticket) || ticket < 1)) add('ticket_number', 'Номер билета — положительное целое число');
  if ('issued_at' in data && !isDate(issued)) add('issued_at', 'Дата в формате ГГГГ-ММ-ДД');
  if ('due_date' in data && !isDate(due)) add('due_date', 'Дата в формате ГГГГ-ММ-ДД');
  if (isDate(issued) && isDate(due)) {
    const days = (Date.parse(due) - Date.parse(issued)) / DAY_MS;
    if (days <= 0) add('due_date', 'Дата возврата должна быть позже даты выдачи');
    else if (days > MAX_LOAN_DAYS) add('due_date', `Срок выдачи не может превышать ${MAX_LOAN_DAYS} дней`);
  }
  return issues;
}

function loanRead(store: Store, loan: Loan) {
  const book = store.books.get(loan.book_id);
  return { ...loan, book: { id: loan.book_id, title: book?.title ?? '' } };
}

function intParam(params: URLSearchParams, name: string, fallback: number, min: number, max: number, issues: ValidationIssue[]) {
  const raw = params.get(name);
  if (raw === null || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    issues.push({ type: 'value_error', loc: ['query', name], msg: `Допустимо от ${min} до ${max}` });
    return fallback;
  }
  return value;
}

function paginate<T>(items: T[], page: number, size: number) {
  return { items: items.slice((page - 1) * size, page * size), total: items.length, page, size };
}

function listBooks(store: Store, params: URLSearchParams): MockResponse {
  const issues: ValidationIssue[] = [];
  const page = intParam(params, 'page', 1, 1, 10_000, issues);
  const size = intParam(params, 'size', 20, 1, 50, issues);
  const q = (params.get('q') ?? '').trim().toLocaleLowerCase('ru');
  const genre = params.get('genre') ?? '';
  const sort = params.get('sort') ?? 'title';
  const availableOnly = params.get('available_only') === 'true';
  if (genre !== '' && !(GENRES as readonly string[]).includes(genre)) {
    issues.push({ type: 'literal_error', loc: ['query', 'genre'], msg: 'Неизвестный жанр' });
  }
  if (!(SORTS as readonly string[]).includes(sort)) {
    issues.push({ type: 'literal_error', loc: ['query', 'sort'], msg: 'Недопустимая сортировка' });
  }
  if (issues.length > 0) return invalid(issues);

  const key = sort.replace('-', '') as 'title' | 'year' | 'rating';
  const direction = sort.startsWith('-') ? -1 : 1;
  const items = [...store.books.values()]
    .map((book) => toRead(store, book))
    .filter((book) => genre === '' || book.genre === genre)
    .filter((book) => !availableOnly || book.copies_available > 0)
    .filter(
      (book) =>
        q === '' ||
        book.title.toLocaleLowerCase('ru').includes(q) ||
        book.author.name.toLocaleLowerCase('ru').includes(q),
    )
    .sort((a, b) => {
      const left = a[key] ?? 0;
      const right = b[key] ?? 0;
      const result = typeof left === 'string' && typeof right === 'string' ? left.localeCompare(right, 'ru') : Number(left) - Number(right);
      return result * direction || a.id - b.id;
    });
  return { status: 200, body: paginate(items, page, size) };
}

export function handle(store: Store, method: string, rawUrl: string, body: unknown): MockResponse {
  const url = new URL(rawUrl, 'http://localhost');
  const path = url.pathname.replace(/\/+$/, '');
  if (path.startsWith('/api/broken')) return { status: 500, body: { detail: 'Внутренняя ошибка сервера' } };

  const route = path.replace(/^\/api\/v1/, '');
  const segments = route.split('/').filter(Boolean);
  const [resource, rawId, nested] = segments;
  const id = rawId === undefined ? undefined : Number(rawId);

  if (route === '/health' && method === 'GET') return { status: 200, body: { status: 'ok' } };

  if (resource === 'books' && rawId === undefined) {
    if (method === 'GET') return listBooks(store, url.searchParams);
    if (method === 'POST') {
      if (!isRecord(body)) return invalid([{ type: 'model_type', loc: ['body'], msg: 'Ожидается объект' }]);
      const issues = validateBook(store, body, false);
      if (issues.length > 0) return invalid(issues);
      const data = body as unknown as Omit<Book, 'id' | 'rating'>;
      if ([...store.books.values()].some((book) => book.isbn === data.isbn)) {
        return { status: 409, body: { detail: 'Книга с таким ISBN уже существует' } };
      }
      const book: Book = { ...data, description: typeof body.description === 'string' ? body.description : '', title: data.title.trim(), id: store.nextBookId(), rating: null };
      store.books.set(book.id, book);
      return { status: 201, body: toRead(store, book) };
    }
  }

  if (resource === 'books' && id !== undefined && nested === undefined) {
    if (!Number.isInteger(id) || id < 1) return invalid([{ type: 'int_parsing', loc: ['path', 'book_id'], msg: 'Ожидается целое число' }]);
    const book = store.books.get(id);
    if (!book) return notFound('Книга');
    if (method === 'GET') return { status: 200, body: toRead(store, book) };
    if (method === 'DELETE') {
      store.books.delete(id);
      return { status: 204 };
    }
    if (method === 'PATCH') {
      if (!isRecord(body)) return invalid([{ type: 'model_type', loc: ['body'], msg: 'Ожидается объект' }]);
      const issues = validateBook(store, body, true, book);
      if (issues.length > 0) return invalid(issues);
      const patch = body as Partial<Book>;
      if (patch.isbn !== undefined && [...store.books.values()].some((other) => other.isbn === patch.isbn && other.id !== id)) {
        return { status: 409, body: { detail: 'Книга с таким ISBN уже существует' } };
      }
      const updated: Book = { ...book, ...patch, id };
      store.books.set(id, updated);
      return { status: 200, body: toRead(store, updated) };
    }
  }

  if (resource === 'loans') {
    if (rawId === undefined && method === 'POST') {
      if (!isRecord(body)) return invalid([{ type: 'model_type', loc: ['body'], msg: 'Ожидается объект' }]);
      const issues = validateLoan(store, body);
      if (issues.length > 0) return invalid(issues);
      const data = body as unknown as Omit<Loan, 'id'>;
      const book = store.books.get(data.book_id);
      if (!book || book.copies_available < 1) {
        return { status: 409, body: { detail: 'Свободных экземпляров этой книги нет' } };
      }
      store.books.set(book.id, { ...book, copies_available: book.copies_available - 1 });
      const loan: Loan = { ...data, reader_name: data.reader_name.trim(), id: store.nextLoanId() };
      store.loans.set(loan.id, loan);
      return { status: 201, body: loanRead(store, loan) };
    }
    if (id !== undefined && method === 'GET') {
      const loan = store.loans.get(id);
      return loan ? { status: 200, body: loanRead(store, loan) } : notFound('Выдача');
    }
  }

  if (resource === 'authors' && method === 'GET') {
    if (rawId === undefined) {
      const issues: ValidationIssue[] = [];
      const page = intParam(url.searchParams, 'page', 1, 1, 10_000, issues);
      const size = intParam(url.searchParams, 'size', 50, 1, 100, issues);
      if (issues.length > 0) return invalid(issues);
      const items = [...store.authors.values()].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      return { status: 200, body: paginate(items, page, size) };
    }
    const author = id === undefined ? undefined : store.authors.get(id);
    if (!author) return notFound('Автор');
    if (nested === undefined) return { status: 200, body: author };
    if (nested === 'books') {
      const items = [...store.books.values()].filter((book) => book.author_id === author.id).map((book) => toRead(store, book));
      return { status: 200, body: paginate(items, 1, items.length || 1) };
    }
  }

  return { status: 404, body: { detail: 'Not Found' } };
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk: Buffer) => {
      raw += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (raw === '') {
        resolve(undefined);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(Symbol('invalid-json'));
      }
    });
  });
}

const DELAY_MS = 400;

export function booknestApi(): Plugin {
  const store = createStore();
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url ?? '';
    if (!url.startsWith('/api/')) {
      next();
      return;
    }
    void readBody(req).then((body) => {
      const result = handle(store, req.method ?? 'GET', url, body);
      setTimeout(() => {
        res.statusCode = result.status;
        if (result.body === undefined) {
          res.end();
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(result.body));
      }, DELAY_MS);
    });
  };
  return {
    name: 'booknest-api-stub',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
