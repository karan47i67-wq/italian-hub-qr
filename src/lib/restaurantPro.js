import { supabase } from './supabaseClient.js';

const OFFLINE_KEY = 'ih_offline_orders_v1';

export async function uploadDishPhotoCompressed(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.78));
  const fileName = `dish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.jpg`;
  const { error } = await supabase.storage.from('dish-images').upload(fileName, blob, { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return supabase.storage.from('dish-images').getPublicUrl(fileName).data.publicUrl;
}

export async function syncItalianOfflineOrders() {
  if (!navigator.onLine) return 0;
  const q = JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]');
  if (!q.length) return 0;
  const rem = [];
  let synced = 0;
  for (const item of q) {
    const { token_number, created_at, ...rpcPayload } = item;
    const { error } = await supabase.rpc('italian_place_order_atomic', rpcPayload);
    if (error) rem.push(item); else synced++;
  }
  localStorage.setItem(OFFLINE_KEY, JSON.stringify(rem));
  return synced;
}

export function printThermalReceipt(order) {
  const win = window.open('', '_blank', 'width=360,height=600');
  if (!win) return;
  const rows = (order.items || []).map((i) => `<tr><td>${i.name} x${i.qty}</td><td style="text-align:right">₹${i.price * i.qty}</td></tr>`).join('');
  win.document.write(`<html><body style="font-family:monospace;width:270px;margin:auto;font-size:12px;"><h3 style="text-align:center">ITALIAN HUB (100% PURE VEG)</h3><p style="text-align:center">Token #${order.token_number || 'NEW'} | ${order.order_type || 'DINE-IN'}</p><hr><table style="width:100%">${rows}</table><hr><h3 style="text-align:right">TOTAL: ₹${order.total}</h3><p style="text-align:center">${order.payment_mode || 'COUNTER'} • Thank You!</p><script>window.print();setTimeout(()=>window.close(),400);</script></body></html>`);
  win.document.close();
}

export async function placeItalianOrderSmart(payload) {
  if (!navigator.onLine) {
    const q = JSON.parse(localStorage.getItem(OFFLINE_KEY) || '[]');
    const localOrder = { ...payload, token_number: 'OFF-' + (q.length + 1), created_at: new Date().toISOString() };
    q.push(localOrder);
    localStorage.setItem(OFFLINE_KEY, JSON.stringify(q));
    return { offline: true, order: localOrder };
  }
  const { data, error } = await supabase.rpc('italian_place_order_atomic', payload);
  if (error) throw error;
  return { offline: false, order: data };
}
