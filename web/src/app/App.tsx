import { AuthProvider } from '../features/auth/AuthProvider';
import { ThemeProvider } from '../features/theme/ThemeProvider';
import { CatalogPage } from '../pages/CatalogPage';
import { SiteHeader } from './SiteHeader';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="page">
          <SiteHeader />
          <CatalogPage />
          <footer className="site-footer">
            <p>© 2026 BookNest. Учебный проект по дисциплине «Современные веб-технологии».</p>
          </footer>
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
