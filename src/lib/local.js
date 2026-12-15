// Offline / no-Supabase backend.
// Everything lives in localStorage and syncs across browser tabs on the same
// device via BroadcastChannel + the `storage` event. This is what makes the app
// fully functional the moment it is opened, with zero configuration.

import { buildSeedMenu } from './menu.js';
import { safeParse } from './format.js';

const K = {
  settings: 'gf_settings_v1',
  menu: 'gf_menu_local_v1',
  orders: 'gf_orders_v1',
  cart: 'gf_cart_v1',
};

export const DEFAULT_SETTINGS = {
  shop_open: true,
  staff_pin: '5911',
  upi_id: '8427425827@pthdc',
};

const channel = (() => {
  try {
    return typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gf_sync') : null;
  } catch {
    return null;
  }
})();

function read(key, fallback) {
  try {
    return safeParse(localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
  try {
    channel && channel.postMessage({ key, at: Date.now() });
  } catch {
    /* ignore */
  }
}

function uid() {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* ignore */
  }
  return 'o_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function todayISO() {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

/* ----------------------------- settings ----------------------------- */
export function getSettings() {
  return { ...DEFAULT_SETTINGS, ...read(K.settings, {}) };
}

export function updateSettings(patch) {
  const next = { ...getSettings(), ...patch };
  write(K.settings, next);
  return next;
}

/* ------------------------------- menu ------------------------------- */
export function getMenu() {
  const cached = read(K.menu, null);
  if (Array.isArray(cached) && cached.length) return cached;
  const seed = buildSeedMenu();
  write(K.menu, seed);
  return seed;
}

export function upsertMenuItem(item) {
  const list = getMenu().slice();
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx >= 0) list[idx] = { ...list[idx], ...item };
  else list.push({ ...item, sort_order: list.length });
  write(K.menu, list);
  return item;
}

export function deleteMenuItem(id) {
  write(K.menu, getMenu().filter((x) => x.id !== id));
}

/* ------------------------------ orders ------------------------------ */
export function listOrders() {
  const o = read(K.orders, []);
  return Array.isArray(o) ? o : [];
}

export function getActiveOrders() {
  return listOrders().filter((o) => o.status === 'PREPARING' || o.status === 'READY');
}

export function getOrder(id) {
  return listOrders().find((o) => o.id === id) || null;
}

export function createOrder(payload) {
  const orders = listOrders();
  const today = todayISO();
  const token =
    orders
      .filter((o) => o.order_date === today)
      .reduce((m, o) => Math.max(m, Number(o.token_number) || 0), 0) + 1;
  const order = {
    id: uid(),
    token_number: token,
    order_date: today,
    status: 'PREPARING',
    created_at: new Date().toISOString(),
    ...payload,
  };
  orders.push(order);
  write(K.orders, orders);
  return order;
}

export function updateOrderStatus(id, status) {
  const orders = listOrders();
  const idx = orders.findIndex((o) => o.id === id);
  if (idx >= 0) {
    orders[idx] = { ...orders[idx], status, updated_at: new Date().toISOString() };
    write(K.orders, orders);
    return orders[idx];
  }
  return null;
}

/* ---------------------------- subscriptions ---------------------------- */
function makeSubscriber(key, cb) {
  const onMessage = () => cb();
  const onStorage = (e) => {
    if (!e.key || e.key === key) cb();
  };
  try {
    channel && channel.addEventListener('message', onMessage);
  } catch {
    /* ignore */
  }
  try {
    window.addEventListener('storage', onStorage);
  } catch {
    /* ignore */
  }
  return () => {
    try {
      channel && channel.removeEventListener('message', onMessage);
    } catch {
      /* ignore */
    }
    try {
      window.removeEventListener('storage', onStorage);
    } catch {
      /* ignore */
    }
  };
}

export function subscribeOrders(cb) {
  return makeSubscriber(K.orders, cb);
}

export function subscribeSettings(cb) {
  return makeSubscriber(K.settings, cb);
}

/* ------------------------------- cart ------------------------------- */
export function readCart() {
  const c = read(K.cart, []);
  return Array.isArray(c) ? c : [];
}

export function writeCart(cart) {
  try {
    localStorage.setItem(K.cart, JSON.stringify(Array.isArray(cart) ? cart : []));
  } catch {
    /* ignore */
  }
}
