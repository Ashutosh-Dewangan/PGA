
import { useState, useEffect, useCallback } from 'react';
import { readStorage, writeStorage } from '../utils/storage';

export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    const fallback =
      typeof initialValue === 'function'
        ? initialValue()
        : initialValue;

    const existing = readStorage(key, undefined);

    // Missing or null data: use default value
    if (existing === undefined || existing === null) {
      return fallback;
    }

    // Validate array data
    if (Array.isArray(fallback)) {
      return Array.isArray(existing) ? existing : fallback;
    }

    // Validate object data
    if (fallback !== null && typeof fallback === 'object') {
      return typeof existing === 'object' && !Array.isArray(existing)
        ? existing
        : fallback;
    }

    return existing;
  });

  // Persist data whenever it changes
  useEffect(() => {
    writeStorage(key, storedValue);
  }, [key, storedValue]);

  // Support both direct values and functional updates
  const setValue = useCallback((value) => {
    setStoredValue((prev) =>
      typeof value === 'function' ? value(prev) : value
    );
  }, []);

  return [storedValue, setValue];
}