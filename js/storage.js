const prefix = "shop-one:";

export function load(key, fallback) {
  try {
    const value = localStorage.getItem(prefix + key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch { /* storage may be unavailable */ }
}
