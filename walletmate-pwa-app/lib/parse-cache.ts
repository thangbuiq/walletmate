import type { ParsedExpense } from "@/lib/validations/parse";

const MAX_ENTRIES = 50;

type Entry = { value: ParsedExpense[]; day: string };
const cache = new Map<string, Entry>();

function today() {
  return new Date().toDateString();
}

/** Same words in a different case or spacing should hit the same entry. */
export function parseCacheKey(text: string, language: string): string {
  return `${language}:${text.trim().replace(/\s+/g, " ").toLowerCase()}`;
}

export function getCachedParse(key: string): ParsedExpense[] | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  // Relative dates ("today", "hôm qua") must be parsed again on another day.
  if (hit.day !== today()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

export function setCachedParse(key: string, value: ParsedExpense[]) {
  if (!cache.has(key) && cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { value, day: today() });
}

export function clearParseCache() {
  cache.clear();
}
