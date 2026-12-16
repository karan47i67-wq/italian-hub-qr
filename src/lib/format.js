// Shared constants + tiny pure helpers. No side effects, no imports.

export const RESTAURANT = {
  name: 'THE ITALIAN HUB',
  tagline: 'Pure Veg · Excellence in every bite',
  addressLine: 'Rurka Kalan, Near Youth Football Club (YFC), Distt. Jalandhar',
  shortAddress: 'Rurka Kalan, Near YFC',
  phoneDisplay: '62843-50621',
  phoneTel: '6284350621',
  prepTimeText: 'Every order will be ready in 15-20 mins',
  prepShort: '15–20 mins prep',
  rating: '4.8',
  defaultUpi: 'paytm.s1itq16@pty',
};

export const LIMITS = {
  maxItems: 20,
  cooldownSec: 45,
  maxTotal: 2500,
  cooldownMs: 60 * 1000,
};

export function formatPrice(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  return v.toLocaleString('en-IN');
}

export function rupee(n) {
  return '\u20B9' + formatPrice(n);
}

export function slugify(s) {
  return (
    String(s || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

// Cosmetic Veg (green) / Non-Veg (red) marker. Category is authoritative so a
// veg dish is never mislabelled (and vice-versa); only mixed categories fall
// back to a name keyword check. Never throws.
const VEG_CATEGORIES = new Set(['Pizza (Small)','Pizza (Regular)','Pizza (Medium)','Pizza (Large)','Pizza Mania','Double Topping Pizza','Pizza Combos & Meals','Burger & Meals','Sandwich','Wrap','Pasta','Fries','Garlic Bread & Parcel','Shakes & Coffee','Mojito & Dessert','Add-Ons']);
const NONVEG_CATEGORIES = new Set(['Starters (Non-Veg)', 'Non-Veg Main Course']);
const NONVEG_RE = /\b(chicken|mutton|egg|chi|kebab|kabab|boti|seekh|lollipop|afghani|fish|prawn|murg|murgh)\b/i;
export function isVeg(item) {
  if (!item) return true;
  if (NONVEG_CATEGORIES.has(item.category)) return false;
  if (VEG_CATEGORIES.has(item.category)) return true;
  return !NONVEG_RE.test(item.name || '');
}

export function safeParse(raw, fallback) {
  try {
    const v = JSON.parse(raw);
    return v === null || v === undefined ? fallback : v;
  } catch {
    return fallback;
  }
}

// Curated bestsellers + a gentle deterministic rule so popular dishes earn the badge.
const BESTSELLER_RE =
  /momos|burger|pizza|butter chicken|paneer tikka|tandoori chicken|biryani|french fry|fries|chilly chicken|manchurian|noodles|shake|mojito|spring roll|tikka|kebab|lollipop|pasta|sandwich|wrap/i;
export function isBestseller(item) {
  if (!item) return false;
  if (BESTSELLER_RE.test(item.name || '')) return true;
  return Number(item.sort_order || 0) % 4 === 0;
}

