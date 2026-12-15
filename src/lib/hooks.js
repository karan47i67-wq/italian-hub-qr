import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from './api.js';
import { buildSeedMenu, readMenuCache, writeMenuCache } from './menu.js';
import { readCart, writeCart } from './local.js';
import { LIMITS } from './format.js';

export function useMenu() {
  const [items, setItems] = useState(() => readMenuCache() || buildSeedMenu());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const fresh = await api.getMenu();
      if (Array.isArray(fresh) && fresh.length) {
        setItems(fresh);
        writeMenuCache(fresh);
      }
    } catch (e) {
      console.warn('[useMenu] refresh failed, keeping cached menu', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { items, setItems, loading, refresh };
}

export function useSettings() {
  const [settings, setSettings] = useState(() => api.getSettingsCached());

  useEffect(() => {
    let unsub = () => {};
    api
      .getSettings()
      .then((s) => s && setSettings(s))
      .catch(() => {});
    try {
      unsub = api.subscribeSettings((s) => s && setSettings(s));
    } catch {
      // ignore
    }
    return () => unsub();
  }, []);

  return { settings, setSettings };
}

export function useActiveOrders(enabled = true) {
  const [orders, setOrders] = useState([]);
  const [syncError, setSyncError] = useState(null);
  const subRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const sub = api.subscribeOrders(setOrders, setSyncError);
    subRef.current = sub;
    return () => {
      sub.unsubscribe();
      subRef.current = null;
    };
  }, [enabled]);

  const refreshOrders = useCallback(() => {
    if (subRef.current && subRef.current.refresh) {
      subRef.current.refresh();
    }
  }, []);

  return { orders, setOrders, syncError, refreshOrders };
}

export function useCart() {
  const [cart, setCart] = useState(() => readCart());

  useEffect(() => {
    writeCart(cart);
  }, [cart]);

  const count = cart.reduce((s, c) => s + c.qty, 0);
  const total = cart.reduce((s, c) => s + c.qty * c.price, 0);

  const qtyOf = useCallback((id) => cart.find((c) => c.id === id)?.qty || 0, [cart]);

  const add = useCallback(
    (item) => {
      const nextCount = count + 1;
      const nextTotal = total + Number(item.price);
      if (nextCount > LIMITS.maxItems || nextTotal > LIMITS.maxTotal) return { ok: false, reason: 'limit' };
      setCart((prev) => {
        const existing = prev.find((c) => c.id === item.id);
        if (existing) return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
        return [...prev, { id: item.id, name: item.name, price: Number(item.price), qty: 1 }];
      });
      return { ok: true };
    },
    [count, total]
  );

  const remove = useCallback((id) => {
    setCart((prev) =>
      prev.map((c) => (c.id === id ? { ...c, qty: c.qty - 1 } : c)).filter((c) => c.qty > 0)
    );
  }, []);

  const clear = useCallback(() => setCart([]), []);

  return { cart, setCart, qtyOf, count, total, add, remove, clear };
}
