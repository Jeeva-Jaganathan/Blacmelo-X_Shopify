/** Recently viewed pieces, newest first, kept in this browser only. */
const KEY = "bm:recently-viewed";
const MAX = 12;

export function recentIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function markViewed(id: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify([id, ...recentIds().filter((x) => x !== id)].slice(0, MAX)));
  } catch {
    /* private mode or full storage: skip */
  }
}
