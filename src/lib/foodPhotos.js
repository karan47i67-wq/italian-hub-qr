// STRICT 1-to-1 photo rule.
//
// Each real dish photo in public/images/photos/ is used EXACTLY ONCE, and only
// on the single classic/main base dish of its family. Every other item —
// flavours, sizes, Half/Full variants, and all unrelated dishes — returns null
// so the card renders as a clean, Zomato-style no-photo card. A wrong, reused
// or mismatched photo can never appear.

const P = (file) => `/images/photos/${file}`;

const norm = (s) => String(s ?? '').trim().toLowerCase();

// base dish (normalised menu name) -> its one and only photo file.
const BASE_PHOTOS = {
  'veggie burger': 'burger.jpg', // classic veg burger
  'cheese margherita 8"': 'pizza.jpg', // classic Margherita
  'veg sandwich': 'sandwich.jpg',
  'white sauce pasta': 'pasta.jpg',
  'veggie hakka noodle': 'noodles.jpg',
  'veg momos': 'momos.jpg',
  'french fry': 'fries.jpg',
  'tandoori chicken half': 'chicken-tikka.jpg',
  'paneer tikka': 'paneer-tikka.jpg',
  'butter chicken half (bone)': 'butter-chicken.jpg',
  'veg biryani': 'biryani-veg.jpg',
  'chicken biryani': 'biryani-chicken.jpg',
  'veg fried rice': 'fried-rice-veg.jpg',
  'chicken fried rice': 'fried-rice-chicken.jpg',
  'plain naan': 'naan.jpg',
  'garam jamun': 'gulab-jamun.jpg',
  'cold coffee': 'cold-coffee.jpg',
};

// Full URL for the base dish, or null when the item must show no photo.
export function photoFor(item) {
  const file = photoFileFor(item);
  return file ? P(file) : null;
}

// The bare photo file name (used by tests/verification), or null.
export function photoFileFor(item) {
  if (!item) return null;
  return BASE_PHOTOS[norm(item.name)] || null;
}
