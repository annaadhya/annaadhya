/**
 * SEO keyword helpers — shared by the admin SEO console (live chip preview)
 * and the storefront (metadata rendering), so both agree on exactly what a
 * saved keyword string turns into.
 */

/** Split a comma-separated keyword string into a clean, de-duplicated list.
 *
 *  - Entries are trimmed; empty entries are dropped.
 *  - De-duplication is case-insensitive and keeps the FIRST spelling, so
 *    "Raw Honey, raw honey" renders once as "Raw Honey".
 *  - Order is preserved (first occurrence wins) — the admin's order is the
 *    storefront's order.
 *  - Hard-capped at `cap` entries (default 50): search engines index only a
 *    small handful of keywords per page, and a huge list only dilutes them.
 *
 *  Blank / null input yields [] — callers treat that as "no keywords set". */
export function splitKeywords(raw: string | null | undefined, cap = 50): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const keyword = part.trim();
    if (!keyword) continue;
    const key = keyword.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(keyword);
    if (out.length >= cap) break;
  }
  return out;
}
