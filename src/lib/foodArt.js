// Category → local transparent SVG food illustration.
// Strictly keyed by item.category (exact string match first, then a small
// alias map for any renamed/edge categories). Always returns a valid path so
// the card never renders a broken image.

export const CATEGORY_ART = {
  'Veg Starters': '/images/starters-veg.svg',
  'Starters (Non-Veg)': '/images/starters-nonveg.svg',
  Burger: '/images/burger.svg',
  Pizza: '/images/pizza.svg',
  Sandwich: '/images/sandwich.svg',
  Pasta: '/images/pasta.svg',
  Wraps: '/images/wrap.svg',
  Noodles: '/images/noodles.svg',
  Manchurian: '/images/manchurian.svg',
  Soup: '/images/soup.svg',
  'Momos & Dip': '/images/momos.svg',
  'Chap & Breakfast': '/images/breakfast.svg',
  'Veg Main Course': '/images/veg-main.svg',
  'Non-Veg Main Course': '/images/nonveg-main.svg',
  'Rice & Biryani': '/images/biryani.svg',
  'Roti & Naan': '/images/naan.svg',
  'Salad & Dessert': '/images/dessert.svg',
  'Shakes & Drinks': '/images/drinks.svg',
};

// Loose aliases (lower-cased) so a renamed category still resolves.
const ALIASES = {
  starters: 'Veg Starters',
  'veg starters': 'Veg Starters',
  'starters (non-veg)': 'Starters (Non-Veg)',
  'starters (non veg)': 'Starters (Non-Veg)',
  'non-veg starters': 'Starters (Non-Veg)',
  burger: 'Burger',
  pizza: 'Pizza',
  sandwich: 'Sandwich',
  pasta: 'Pasta',
  wraps: 'Wraps',
  wrap: 'Wraps',
  noodles: 'Noodles',
  manchurian: 'Manchurian',
  soup: 'Soup',
  'momos & dip': 'Momos & Dip',
  'momos and dip': 'Momos & Dip',
  'chap & breakfast': 'Chap & Breakfast',
  'chap and breakfast': 'Chap & Breakfast',
  breakfast: 'Chap & Breakfast',
  'veg main course': 'Veg Main Course',
  'non-veg main course': 'Non-Veg Main Course',
  'rice & biryani': 'Rice & Biryani',
  'rice and biryani': 'Rice & Biryani',
  biryani: 'Rice & Biryani',
  'roti & naan': 'Roti & Naan',
  'roti and naan': 'Roti & Naan',
  naan: 'Roti & Naan',
  'salad & dessert': 'Salad & Dessert',
  'salad and dessert': 'Salad & Dessert',
  dessert: 'Salad & Dessert',
  'shakes & drinks': 'Shakes & Drinks',
  'shakes and drinks': 'Shakes & Drinks',
  drinks: 'Shakes & Drinks',
  shakes: 'Shakes & Drinks',
};

const FALLBACK = '/images/starters-veg.svg';

// Resolve the transparent SVG illustration for a menu item by its category.
export function artFor(item) {
  const cat = String(item?.category || '').trim();
  if (CATEGORY_ART[cat]) return CATEGORY_ART[cat];
  const key = cat.toLowerCase();
  const alias = ALIASES[key];
  if (alias && CATEGORY_ART[alias]) return CATEGORY_ART[alias];
  return FALLBACK;
}
