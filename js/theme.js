// Доп. задание ЛР 2: ручной переключатель темы с сохранением выбора.
// Без JS кнопка скрыта, а тема следует системной настройке.
const STORAGE_KEY = 'booknest-theme';
const root = document.documentElement;

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function currentTheme() {
  return root.dataset.theme
    ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

function applyTheme(theme, button) {
  root.dataset.theme = theme;
  if (button) {
    const isDark = theme === 'dark';
    button.setAttribute('aria-pressed', String(isDark));
  }
}

const saved = readSaved();
if (saved === 'light' || saved === 'dark') {
  root.dataset.theme = saved;
}

document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('.theme-toggle');
  if (!button) return;

  button.hidden = false;
  applyTheme(currentTheme(), button);

  button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, button);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // приватный режим — выбор просто не сохранится
    }
  });
});
