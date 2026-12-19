export function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return value === null || typeof value !== typeof fallback || Array.isArray(value) !== Array.isArray(fallback)
      ? fallback
      : value;
  } catch {
    return fallback;
  }
}
