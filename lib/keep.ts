// What the paper keeps between visits, in this browser only (localStorage).
// Every read and write is wrapped: storage can be full, blocked or missing, and
// then the site simply forgets, as if it were the first visit.

export function keep<T>(key: string, value: T | null) {
  try {
    if (value === null) localStorage.removeItem(`paper:${key}`);
    else localStorage.setItem(`paper:${key}`, JSON.stringify(value));
  } catch {
    /* nothing kept */
  }
}

export function kept<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`paper:${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
