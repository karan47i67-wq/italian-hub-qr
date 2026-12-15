// =====================================================================
// GOLDEN FOOD — menu seeder
//
// Pushes the complete bundled menu + default settings to Supabase.
// Run AFTER creating the tables with supabase/schema.sql.
//
//   1) copy .env.example to .env and fill in the values
//   2) npm run seed
//
// Uses the SERVICE ROLE key (server-side only). Never ship it to a browser.
// =====================================================================

import { createClient } from '@supabase/supabase-js';

// Load .env if present (Node 20.12+). Harmless if the file is absent.
try {
  if (typeof process.loadEnvFile === 'function') process.loadEnvFile('.env');
} catch {
  /* no .env file - rely on real environment variables */
}

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    '\n[seed] Missing configuration.\n' +
      '       Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file.\n'
  );
  process.exit(1);
}

const { MENU_SEED } = await import(new URL('../src/data/menuSeed.js', import.meta.url));
const { slugify } = await import(new URL('../src/lib/format.js', import.meta.url));

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const rows = MENU_SEED.map((it, i) => ({
  id: slugify(it.name),
  name: it.name,
  price: Number(it.price) || 0,
  category: it.category,
  is_available: true,
  sort_order: i,
}));

// De-duplicate by id (defensive: a duplicate name would collide on the PK).
const byId = new Map();
for (const r of rows) byId.set(r.id, r);
const unique = [...byId.values()];

console.log(`[seed] Upserting ${unique.length} menu items…`);

const CHUNK = 200;
for (let i = 0; i < unique.length; i += CHUNK) {
  const chunk = unique.slice(i, i + CHUNK);
  const { error } = await supabase.from('menu_items').upsert(chunk, { onConflict: 'id' });
  if (error) {
    console.error('[seed] Failed to upsert menu items:', error.message);
    process.exit(1);
  }
  console.log(`[seed]   …${Math.min(i + CHUNK, unique.length)}/${unique.length}`);
}

const { error: settingsError } = await supabase
  .from('store_settings')
  .upsert({ id: 1, shop_open: true, staff_pin: '1234', upi_id: 'goldenfood@upi' }, { onConflict: 'id' });

if (settingsError) {
  console.error('[seed] Failed to upsert settings:', settingsError.message);
  process.exit(1);
}

console.log('\n[seed] Done. Menu + settings are ready in Supabase.');
console.log('[seed] Staff panel PIN: 1234  (change it in the app: /staff -> Menu & Shop Manager -> Settings)');
