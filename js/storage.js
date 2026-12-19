const STORAGE_KEY = 'booknest:catalog:v2';

export function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function save({ filters, wishlist }) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ filters, wishlist }));
  } catch {
    return false;
  }
  return true;
}
