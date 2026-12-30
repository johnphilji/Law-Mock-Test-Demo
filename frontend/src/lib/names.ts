/**
 * Display-name helpers shared by the API and the UI.
 */

const PLACEHOLDERS = new Set([
  "test", "testing", "tester", "test user", "testuser", "user", "student", "name", "your name", "full name",
  "abc", "abcd", "abcde", "asdf", "qwerty", "xyz", "demo", "sample", "guest", "admin", "na", "n/a", "none", "null", "undefined",
]);

/** Normalises whitespace in a typed name. */
export function cleanName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

/** Same rule the profile form enforces: letters (any script), spaces, dots, hyphens and apostrophes. */
export function isValidName(name: string): boolean {
  return name.length >= 2 && name.length <= 80 && /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(name);
}

/**
 * True when a stored name is clearly not a real name ("test", "user", "a1", an
 * email address...). Such accounts are asked for their real name.
 */
export function isPlaceholderName(name: string | null | undefined): boolean {
  const n = cleanName(name ?? "").toLowerCase();
  if (n.length < 2) return true;
  if (PLACEHOLDERS.has(n)) return true;
  if (/\d/.test(n) || n.includes("@")) return true;
  if (/^(.)\1+$/.test(n.replace(/\s/g, ""))) return true; // "aaaa", "xx"
  return false;
}
