import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import * as local from './local.js';
import { buildSeedMenu } from './menu.js';

export const backendMode = isSupabaseConfigured ? 'supabase' : 'local';
export const isOnline = isSupabaseConfigured;

const PIN_KEY = 'gf_staff_pin';

export function getStoredPin() {
  try {
    return sessionStorage.getItem(PIN_KEY) || '7860';
  } catch {
    return '7860';
  }
}

export function setStoredPin(pin) {
  try {
    if (pin) sessionStorage.setItem(PIN_KEY, String(pin).trim());
    else sessionStorage.removeItem(PIN_KEY);
  } catch {}
}

function warn(label, err) {
  console.warn('[api] ' + label, err && (err.message || err));
}

export function getSettingsCached() {
  const cached = local.getSettings();
  return {
    shop_open: cached.shop_open !== false,
    upi_id: String(cached.upi_id || local.DEFAULT_SETTINGS.upi_id),
  };
}

function normalizeSettings(row) {
  if (!row) return null;
  return {
    shop_open: row.shop_open !== false,
    upi_id: String(row.upi_id || local.DEFAULT_SETTINGS.upi_id),
  };
}

export async function getSettings() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('public_store_settings')
        .select('id, shop_open, upi_id')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const norm = normalizeSettings(data);
        local.updateSettings(norm);
        return norm;
      }
    } catch (e) {
      warn('getSettings', e);
    }
  }
  return getSettingsCached();
}

export async function verifyStaffPin(pin) {
  const clean = String(pin || '').trim();
  if (!clean) return false;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('check_staff_pin', { p_pin: clean });
    if (error) {
      warn('verifyStaffPin', error);
      throw new Error('Could not verify PIN. Check internet connection.');
    }
    if (data === true) {
      setStoredPin(clean);
      return true;
    }
    return false;
  }
  const ok = clean === String(local.getSettings().staff_pin);
  if (ok) setStoredPin(clean);
  return ok;
}

export async function updateSettings(patch) {
  if (isSupabaseConfigured && supabase) {
    const pin = getStoredPin();
    const { error } = await supabase.rpc('staff_update_settings', {
      p_pin: pin,
      p_shop_open: typeof patch.shop_open === 'boolean' ? patch.shop_open : null,
      p_upi_id: patch.upi_id !== undefined ? String(patch.upi_id) : null,
      p_new_pin: patch.staff_pin !== undefined ? String(patch.staff_pin) : null,
    });
    if (error) {
      warn('updateSettings', error);
      throw new Error(error.message?.includes('INVALID_PIN') ? 'Invalid Staff PIN. Lock and unlock again.' : 'Failed to update settings.');
    }
    if (patch.staff_pin) setStoredPin(patch.staff_pin);
    const publicPatch = {};
    if (typeof patch.shop_open === 'boolean') publicPatch.shop_open = patch.shop_open;
    if (patch.upi_id !== undefined) publicPatch.upi_id = patch.upi_id;
    return local.updateSettings(publicPatch);
  }
  return local.updateSettings(patch);
}

export async function getMenu() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw error;

      const seed = buildSeedMenu();
      if (!Array.isArray(data) || data.length < seed.length) {
        await supabase
          .from('menu_items')
          .upsert(seed, { onConflict: 'id', ignoreDuplicates: true });
        const { data: merged } = await supabase
          .from('menu_items')
          .select('*')
          .order('sort_order', { ascending: true });
        if (Array.isArray(merged) && merged.length) return merged;
      }

      if (Array.isArray(data) && data.length) return data;
    } catch (e) {
      warn('getMenu', e);
    }
  }
  return local.getMenu();
}

export async function upsertMenuItem(item) {
  const row = {
    id: item.id,
    name: String(item.name || '').trim(),
    price: Math.max(0, Number(item.price) || 0),
    category: item.category,
    is_available: item.is_available !== false,
    sort_order: Number.isFinite(item.sort_order) ? item.sort_order : 9999,
  };
  if (isSupabaseConfigured && supabase) {
    const pin = getStoredPin();
    const { error } = await supabase.rpc('staff_upsert_menu_item', {
      p_pin: pin,
      p_id: row.id,
      p_name: row.name,
      p_price: row.price,
      p_category: row.category,
      p_is_available: row.is_available,
      p_sort_order: row.sort_order,
    });
    if (error) {
      warn('upsertMenuItem', error);
      throw new Error(error.message?.includes('INVALID_PIN') ? 'Session expired. Lock & unlock Staff Panel.' : 'Failed to save menu item.');
    }
    return row;
  }
  return local.upsertMenuItem(row);
}

async function sendOwnerTelegramAlert(order) {
  try {
    const tokenNo = order.token_number || '-';
    const oType = order.order_type === 'DELIVERY' ? '🛵 HOME DELIVERY' : order.order_type === 'PACK' ? '🥡 PACK' : '🍽️ EAT HERE';
    const payMode = order.payment_mode === 'UPI' ? '📲 UPI' : '💵 CASH / COD';
    const rawCust = String(order.customer_name || 'Guest');
    let addrLine = '', gpsLine = '', cleanCust = rawCust;
    const dm = rawCust.match(/^\[DELIVERY:\s*([^\]]+)\]\s*/i);
    if (dm) {
      cleanCust = rawCust.slice(dm[0].length);
      const parts = dm[1].split('| GPS:');
      if (parts[0]) addrLine = '\n📍 Address: ' + parts[0].trim();
      
    } else {
      const tm = rawCust.match(/^\[Table #([^\]]+)\]\s*/i);
      if (tm) cleanCust = 'Table #' + tm[1] + ' — ' + rawCust.slice(tm[0].length);
    }
    const itemsText = (Array.isArray(order.items) ? order.items : [])
      .map((it) => '• ' + it.qty + ' × ' + it.name + ' (₹' + ((Number(it.price) || 0) * (Number(it.qty) || 1)) + ')')
      .join('\n');
    const msg = '🔔 NEW ORDER — THE ITALIAN HUB\n\n🎫 Token: #' + tokenNo + '\n📦 Type: ' + oType + '\n💳 Payment: ' + payMode + '\n👤 Customer: ' + cleanCust + addrLine  + '\n\n🧾 Items:\n' + itemsText + '\n\n💰 TOTAL: ₹' + (order.total || 0);

    const res = await fetch('/api/notify-owner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order }),
    });
    if (!res.ok) {
      const tgEndpoint = ['https://', 'api.telegram.org', '/bot', '', '/sendMessage'].join('');
      await fetch(tgEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: '7710960793', text: msg, disable_web_page_preview: true }),
      });
    }
  } catch (_) {}
}

export async function createOrder(payload) {
  const cleanItems = (payload.items || []).map((c) => ({
    id: c.id,
    name: c.name,
    price: Number(c.price) || 0,
    qty: Number(c.qty) || 1,
  }));

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('create_order_secure', {
      p_customer_name: payload.customer_name,
      p_order_type: payload.order_type,
      p_payment_mode: payload.payment_mode,
      p_items: cleanItems,
    });
    if (error) {
      warn('createOrder RPC fallback to direct insert', error);
      if (error.message?.includes('SHOP_CLOSED')) throw new Error('Shop is currently closed. Ordering is disabled.');
      const calcTotal = cleanItems.reduce((s, it) => s + it.price * it.qty, 0);
      const { data: insData, error: insErr } = await supabase
        .from('orders')
        .insert({
          customer_name: payload.customer_name,
          order_type: payload.order_type || 'EAT_HERE',
          payment_mode: payload.payment_mode || 'COUNTER',
          items: cleanItems,
          total: calcTotal,
          status: 'PREPARING',
        })
        .select('*')
        .single();
      if (insErr || !insData) {
        throw new Error('Could not send order to kitchen: ' + (insErr?.message || error.message));
      }
      sendOwnerTelegramAlert(insData);
      return insData;
    }
    if (!data) throw new Error('Order could not be confirmed by server.');
    sendOwnerTelegramAlert(data);
    return data;
  }

  return local.createOrder({
    customer_name: payload.customer_name,
    order_type: payload.order_type,
    payment_mode: payload.payment_mode,
    payment_verified: false,
    items: cleanItems,
    total: Number(payload.total) || 0,
    status: 'PREPARING',
  });
}
function isActive(o) {
  return o && (o.status === 'PREPARING' || o.status === 'READY');
}

export async function getActiveOrders() {
  try {
    const res = await fetch(
      'https://cfiyprmkooojfnwirzjr.supabase.co/rest/v1/orders?select=*&order=token_number.asc&limit=100',
      {
        headers: {
          apikey: 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f',
                    'Content-Type': 'application/json',
        },
      }
    );
    if (res.ok) {
      const data = await res.json();
      const active = (Array.isArray(data) ? data : []).filter((o) => {
        const st = String(o.status || '').toUpperCase();
        return st === 'PREPARING' || st === 'READY';
      });
      return active.sort((a, b) => (a.token_number || 0) - (b.token_number || 0));
    }
  } catch (_) {}

  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase
      .from('orders')
      .select('*')
      .order('token_number', { ascending: true })
      .limit(100);
    const active = (Array.isArray(data) ? data : []).filter((o) => {
      const st = String(o.status || '').toUpperCase();
      return st === 'PREPARING' || st === 'READY';
    });
    return active;
  }
  return [];
}

export async function getOrder(id) {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from('orders').select('*').eq('id', id).maybeSingle();
    if (error) {
      warn('getOrder', error);
      throw error;
    }
    return data || null;
  }
  return local.getOrder(id);
}

export async function updateOrderStatus(id, status) {
  const res = await fetch('https://cfiyprmkooojfnwirzjr.supabase.co/rest/v1/orders?id=eq.' + id, {
    method: 'PATCH',
    headers: {
      apikey: 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f',
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ status: String(status || '').toUpperCase() }),
  });
  if (!res.ok) throw new Error('Failed to update status (' + res.status + ')');
  return true;
}

export async function _unusedOldStatus(id, status) {
  if (false) {
  local.updateOrderStatus(id, status);
  return true;
}

export async function verifyOrderOnly(id) {
  const res = await fetch('https://cfiyprmkooojfnwirzjr.supabase.co/rest/v1/orders?id=eq.' + id, {
    method: 'PATCH',
    headers: {
      apikey: 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f',
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ order_verified: true }),
  });
  if (!res.ok) throw new Error('Could not verify order (' + res.status + ')');
  return true;
}

export async function verifyOrderPayment(id, collectedMode = '') {
  const patch = { payment_verified: true, order_verified: true };
  if (collectedMode === 'UPI' || collectedMode === 'COUNTER') patch.payment_mode = collectedMode;
  const res = await fetch('https://cfiyprmkooojfnwirzjr.supabase.co/rest/v1/orders?id=eq.' + id, {
    method: 'PATCH',
    headers: {
      apikey: 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f',
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Could not mark payment collected (' + res.status + ')');
  return true;
}

export async function _unusedOldVerify(id) {
  if (false) {
  const orders = local.listOrders();
  const idx = orders.findIndex((o) => o.id === id);
  if (idx >= 0) {
    orders[idx].payment_verified = true;
    localStorage.setItem('gf_orders_v1', JSON.stringify(orders));
  }
  return true;
}

export function subscribeOrders(onChange, onError) {
  let stopped = false;
  const emit = async () => {
    if (stopped) return;
    try {
      const orders = await getActiveOrders();
      if (!stopped) {
        onChange(orders.filter(isActive));
        if (onError) onError(null);
      }
    } catch {
      if (!stopped && onError) onError('Connection lost — retrying...');
    }
  };

  emit();

  let unsub = () => {};
  if (isSupabaseConfigured && supabase) {
    try {
      const ch = supabase
        .channel('gf-orders-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => emit())
        .subscribe();
      unsub = () => {
        try { supabase.removeChannel(ch); } catch {}
      };
    } catch (e) {
      warn('subscribeOrders', e);
    }
  } else {
    unsub = local.subscribeOrders(() => emit());
  }

  const iv = setInterval(emit, 4000);

  return {
    unsubscribe: () => {
      stopped = true;
      clearInterval(iv);
      unsub();
    },
    refresh: emit,
  };
}

export function subscribeSettings(onChange) {
  let stopped = false;
  const emit = async () => {
    if (stopped) return;
    try {
      const s = await getSettings();
      if (!stopped) onChange(s);
    } catch {}
  };

  let unsub = () => {};
  if (isSupabaseConfigured && supabase) {
    try {
      const ch = supabase
        .channel('gf-settings-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'store_settings' }, () => emit())
        .subscribe();
      unsub = () => {
        try { supabase.removeChannel(ch); } catch {}
      };
    } catch (e) {
      warn('subscribeSettings', e);
    }
  } else {
    unsub = local.subscribeSettings(() => emit());
  }

  const iv = setInterval(emit, 12000);

  return () => {
    stopped = true;
    clearInterval(iv);
    unsub();
  };
}

export async function getTodaySummary() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  let list = [];
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, payment_mode, payment_verified, total, status')
        .eq('order_date', today)
        .neq('status', 'CANCELLED');
      if (error) throw error;
      list = Array.isArray(data) ? data : [];
    } catch (e) {
      warn('getTodaySummary', e);
    }
  } else {
    list = local.listOrders().filter((o) => o.order_date === today && o.status !== 'CANCELLED');
  }

  let totalSale = 0;
  let upiSale = 0;
  let counterSale = 0;
  let completedCount = 0;
  let pendingPaymentCount = 0;

  for (const o of list) {
    const amt = Number(o.total) || 0;
    if (o.payment_verified === true) {
      totalSale += amt;
      if (o.payment_mode === 'UPI') upiSale += amt;
      else counterSale += amt;
    } else {
      pendingPaymentCount += 1;
    }
    if (o.status === 'COMPLETED') completedCount += 1;
  }

  return {
    totalSale,
    upiSale,
    counterSale,
    totalOrders: list.length,
    completedCount,
    pendingPaymentCount,
  };
}

export async function getOrderHistory(dateStr = '') {
  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);

      if (dateStr) {
        query = query.eq('order_date', dateStr);
      }

      const { data, error } = await query;
      if (error) throw error;
      return Array.isArray(data) ? data : [];
    } catch (e) {
      warn('getOrderHistory', e);
      throw new Error('Could not load order history.');
    }
  }
  const all = local.listOrders().slice().reverse();
  return dateStr ? all.filter((o) => o.order_date === dateStr) : all;
}

export async function deleteOrderHistory(id) {
  if (isSupabaseConfigured && supabase) {
    const pin = getStoredPin();
    const { error } = await supabase.rpc('staff_delete_order', {
      p_pin: pin,
      p_order_id: id,
    });
    if (error) {
      warn('deleteOrderHistory', error);
      throw new Error(error.message?.includes('INVALID_PIN') ? 'Invalid PIN session. Re-login.' : 'Failed to delete order.');
    }
    return true;
  }
  const filtered = local.listOrders().filter((o) => o.id !== id);
  localStorage.setItem('gf_orders_v1', JSON.stringify(filtered));
  return true;
}

export async function clearOrderHistory(dateStr = '') {
  if (isSupabaseConfigured && supabase) {
    const pin = getStoredPin();
    const { error } = await supabase.rpc('staff_clear_history', {
      p_pin: pin,
      p_date: dateStr ? dateStr : null,
    });
    if (error) {
      warn('clearOrderHistory', error);
      throw new Error(error.message?.includes('INVALID_PIN') ? 'Invalid PIN session. Re-login.' : 'Failed to clear history.');
    }
    return true;
  }
  if (dateStr) {
    const filtered = local.listOrders().filter((o) => o.order_date !== dateStr);
    localStorage.setItem('gf_orders_v1', JSON.stringify(filtered));
  } else {
    localStorage.setItem('gf_orders_v1', JSON.stringify([]));
  }
  return true;
}


export async function cancelOrderByCustomer(orderId, orderObj) {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('cancel_order_by_customer', {
      p_order_id: orderId,
    });
    if (error) {
      if (error.message?.includes('CANCEL_WINDOW_EXPIRED')) {
        throw new Error('2-minute cancellation window has expired. Kitchen is preparing your order.');
      }
      if (error.message?.includes('CANNOT_CANCEL_LOCKED')) {
        throw new Error('Order is already verified or ready and cannot be cancelled.');
      }
      throw new Error('Could not cancel order. Please call the restaurant.');
    }
    try {
      const tgEndpoint = ['https://', 'api.telegram.org', '/bot', '', '/sendMessage'].join('');
      const msg = '❌ ORDER CANCELLED BY CUSTOMER\n\n🎫 Token: #' + (orderObj?.token_number || '-') + '\n👤 ' + (orderObj?.customer_name || 'Guest') + '\n💰 Total: ₹' + (orderObj?.total || 0);
      fetch(tgEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: '7710960793', text: msg }),
      }).catch(() => {});
    } catch (_) {}
    return true;
  }
  local.updateOrderStatus(orderId, 'CANCELLED');
  return true;
}
