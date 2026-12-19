import { useEffect, useState } from 'react';

function read<T>(key: string, sanitize: (value: unknown) => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return sanitize(raw === null ? undefined : JSON.parse(raw));
  } catch {
    return sanitize(undefined);
  }
}

export function useStoredState<T>(key: string, sanitize: (value: unknown) => T) {
  const [value, setValue] = useState<T>(() => read(key, sanitize));

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return;
    }
  }, [key, value]);

  return [value, setValue] as const;
}
