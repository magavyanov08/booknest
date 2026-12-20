import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RequireAuth } from '../features/auth/RequireAuth';
import { BookPage } from '../pages/BookPage';
import { CatalogPage } from '../pages/CatalogPage';
import { LoanPage } from '../pages/LoanPage';
import { LoansPage } from '../pages/LoansPage';
import { NewArrivalsPage } from '../pages/NewArrivalsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { WishlistPage } from '../pages/WishlistPage';
import { Layout } from './Layout';

const loadLoginPage = async () => ({ Component: (await import('../pages/LoginPage')).LoginPage });

const loadRegisterPage = async () => ({ Component: (await import('../pages/RegisterPage')).RegisterPage });

const loadLoanFormPage = async () => {
  const { LoanFormPage } = await import('../pages/LoanFormPage');
  return {
    Component: () => (
      <RequireAuth role="librarian">
        <LoanFormPage />
      </RequireAuth>
    ),
  };
};

const loadFormPage = async () => {
  const { BookFormPage } = await import('../pages/BookFormPage');
  return {
    Component: () => (
      <RequireAuth role="librarian">
        <BookFormPage />
      </RequireAuth>
    ),
  };
};

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/books" replace /> },
      { path: 'books', element: <CatalogPage /> },
      { path: 'books/new', lazy: loadFormPage },
      { path: 'new-arrivals', element: <NewArrivalsPage /> },
      {
        path: 'loans',
        element: (
          <RequireAuth>
            <LoansPage />
          </RequireAuth>
        ),
      },
      { path: 'loans/new', lazy: loadLoanFormPage },
      {
        path: 'loans/:loanId',
        element: (
          <RequireAuth>
            <LoanPage />
          </RequireAuth>
        ),
      },
      { path: 'books/:bookId', element: <BookPage /> },
      { path: 'books/:bookId/edit', lazy: loadFormPage },
      {
        path: 'wishlist',
        element: (
          <RequireAuth>
            <WishlistPage />
          </RequireAuth>
        ),
      },
      { path: 'login', lazy: loadLoginPage },
      { path: 'register', lazy: loadRegisterPage },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
