const PREFIX = 'interviewai:';

export const STORAGE_KEYS = {
  users: 'users',
  session: 'session',
  theme: 'theme',
  settings: 'settings',
  interviews: 'interviews',
  activeInterview: 'activeInterview',
  notifications: 'notifications',
  seeded: 'seeded',
};

export function readItem(key, fallback = null) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[storage] Could not read "${key}"`, error);
    return fallback;
  }
}

export function writeItem(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[storage] Could not write "${key}"`, error);
    return false;
  }
}

export function removeItem(key) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch (error) {
    console.warn(`[storage] Could not remove "${key}"`, error);
  }
}

export function clearAppStorage() {
  try {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch (error) {
    console.warn('[storage] Could not clear app data', error);
  }
}

export function createId(prefix = 'id') {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${random}`;
}
