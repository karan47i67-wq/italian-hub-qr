import { MENU_SEED, CATEGORIES } from '../data/menuSeed.js';
import { slugify, safeParse } from './format.js';

export { CATEGORIES };

const MENU_CACHE_KEY = 'gf_menu_v1';

// The bundled menu, used instantly on first paint (before any network call) and
// as the seed pushed to Supabase on the very first run.
export function buildSeedMenu() {
  return MENU_SEED.map((it, i) => ({
    id: slugify(it.name),
    name: it.name,
    price: Number(it.price) || 0,
    category: it.category,
    is_available: true,
    sort_order: i,
  }));
}

export function readMenuCache() {
  try {
    const parsed = safeParse(localStorage.getItem(MENU_CACHE_KEY), null);
    if (parsed && Array.isArray(parsed.items) && parsed.items.length) return parsed.items;
  } catch {
    /* ignore */
  }
  return null;
}

export function writeMenuCache(items) {
  try {
    localStorage.setItem(MENU_CACHE_KEY, JSON.stringify({ ts: Date.now(), items }));
  } catch {
    /* quota / private mode - never fatal */
  }
}
