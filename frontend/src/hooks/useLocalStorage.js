import { useState, useEffect, useCallback } from 'react';
import { readStorage, writeStorage } from '../utils/storage';

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    const existing = readStorage(key, undefined);
    if (existing !== undefined) return existing;
    return typeof initialValue === 'function' ? initialValue() : initialValue;
  });

  useEffect(() => {
    writeStorage(key, storedValue);
  }, [key, storedValue]);

  const setValue = useCallback((value) => {
    setStoredValue((prev) => (typeof value === 'function' ? value(prev) : value));
  }, []);

  return [storedValue, setValue];
}
