const STORAGE_PREFIX = 'pga_';

export const STORAGE_KEYS = {
  THEME: `${STORAGE_PREFIX}theme`,
  AUTH_USER: `${STORAGE_PREFIX}auth_user`,
  AUTH_USERS_DB: `${STORAGE_PREFIX}demo_users`,
  AUTH_REMEMBER: `${STORAGE_PREFIX}remember_me`,
  AUTH_INITIALIZED: `${STORAGE_PREFIX}auth_initialized`,
  TASKS: `${STORAGE_PREFIX}tasks`,
  GOALS: `${STORAGE_PREFIX}goals`,
  MOODS: `${STORAGE_PREFIX}mood_entries`,
  JOURNAL: `${STORAGE_PREFIX}journal`,
  NOTES: `${STORAGE_PREFIX}notes`,
  REFLECTIONS: `${STORAGE_PREFIX}reflections`,
  CONVERSATIONS: `${STORAGE_PREFIX}conversations`,
  LEARNING: `${STORAGE_PREFIX}learning_state`,
  ACTIVITY: `${STORAGE_PREFIX}activity_log`,
  SETTINGS: `${STORAGE_PREFIX}settings`,
  NOTIFICATIONS: `${STORAGE_PREFIX}notifications`,
};

export function readStorage(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function clearAllPGAData({ preserveAuth = false } = {}) {
  try {
    const keysToRemove = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        if (
          preserveAuth &&
          (k === STORAGE_KEYS.AUTH_USER ||
            k === STORAGE_KEYS.AUTH_USERS_DB ||
            k === STORAGE_KEYS.AUTH_REMEMBER ||
            k === STORAGE_KEYS.AUTH_INITIALIZED)
        ) {
          continue;
        }
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}
