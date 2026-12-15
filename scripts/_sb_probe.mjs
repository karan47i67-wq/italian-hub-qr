// TEMPORARY connectivity probe — deleted after the test.
import { createClient } from '@supabase/supabase-js';

const URL = 'https://supabase.co';
const KEY = 'sb_publishable_2JDSRygXXnOPQaKCCfaB-BQ_G7C1QwIK';

const supabase = createClient(URL, KEY, { auth: { persistSession: false } });

const withTimeout = (p, ms) =>
  Promise.race([
    p,
    new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT after ' + ms + 'ms')), ms)),
  ]);

async function main() {
  // 1) select from orders
  try {
    const { data, error } = await withTimeout(
      supabase.from('orders').select('*').limit(1),
      15000
    );
    console.log('SELECT orders ->', error ? 'ERROR: ' + error.message : 'OK, rows=' + (data ? data.length : 'null'));
  } catch (e) {
    console.log('SELECT orders -> THREW:', e.message);
  }

  // 2) insert into orders
  try {
    const { data, error } = await withTimeout(
      supabase
        .from('orders')
        .insert({
          customer_name: 'TEST PROBE',
          order_type: 'EAT_HERE',
          payment_mode: 'COUNTER',
          items: [{ name: 'Veggie Burger', price: 70, qty: 1 }],
          total: 70,
          status: 'PREPARING',
          order_date: new Date().toISOString().slice(0, 10),
        })
        .select()
        .single(),
      15000
    );
    console.log('INSERT order ->', error ? 'ERROR: ' + error.message : 'OK, id=' + (data && data.id));
  } catch (e) {
    console.log('INSERT order -> THREW:', e.message);
  }
}

main();
