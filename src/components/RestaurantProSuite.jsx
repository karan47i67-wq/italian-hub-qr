import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { uploadDishPhotoCompressed, syncItalianOfflineOrders, printThermalReceipt } from '../lib/restaurantPro.js';

const h = React.createElement;

export default function RestaurantProSuite() {
  const [open, setOpen] = useState(false);
  if (typeof window !== 'undefined' && !window.location.pathname.includes('staff')) return null;
  const [online, setOnline] = useState(navigator.onLine);
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    id: '', name: '', category: 'Pizza', cost_price: '', price: '',
    stock_qty: '50', service_mode: 'BOTH', variants_text: 'Regular:0, Medium:80, Large:150', file: null
  });

  async function loadAll() {
    const { data: m } = await supabase.from('menu_items').select('*').order('category').order('name');
    if (m) setItems(m);
    const today = new Date().toISOString().slice(0, 10);
    const { data: o } = await supabase.from('orders').select('*').gte('order_date', today).order('created_at', { ascending: false });
    if (o) setOrders(o);
  }

  useEffect(() => {
    const onNet = async () => { setOnline(navigator.onLine); if (navigator.onLine && (await syncItalianOfflineOrders()) > 0) loadAll(); };
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    syncItalianOfflineOrders();
    return () => { window.removeEventListener('online', onNet); window.removeEventListener('offline', onNet); };
  }, []);

  useEffect(() => { if (open) loadAll(); }, [open]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const image_url = form.file ? await uploadDishPhotoCompressed(form.file) : undefined;
      const variants = form.variants_text.split(',').map(s => s.trim()).filter(Boolean).map(p => {
        const [l, x] = p.split(':');
        return { label: (l || '').trim(), extra: Number(x || 0) };
      });
      const id = form.id || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString().slice(-4);
      const payload = {
        id, name: form.name.trim(), category: form.category.trim() || 'Pizza',
        cost_price: Number(form.cost_price || 0), price: Number(form.price || 0),
        stock_qty: parseInt(form.stock_qty || '0', 10),
        is_available: parseInt(form.stock_qty || '0', 10) > 0,
        service_mode: form.service_mode, is_veg: true, variants
      };
      if (image_url) payload.image_url = image_url;
      const { error } = await supabase.rpc('italian_staff_upsert_dish', { p_id: payload.id, p_name: payload.name, p_category: payload.category, p_cost_price: payload.cost_price, p_price: payload.price, p_stock_qty: payload.stock_qty, p_service_mode: payload.service_mode, p_variants: payload.variants, p_image_url: payload.image_url || null });
      if (error) throw error;
      setForm({ id: '', name: '', category: 'Pizza', cost_price: '', price: '', stock_qty: '50', service_mode: 'BOTH', variants_text: 'Regular:0, Medium:80, Large:150', file: null });
      await loadAll();
    } catch (err) { alert('Error: ' + err.message); } finally { setSaving(false); }
  }

  function editItem(it) {
    const vText = Array.isArray(it.variants) && it.variants.length ? it.variants.map(v => v.label + ':' + v.extra).join(', ') : 'Regular:0, Medium:80, Large:150';
    setForm({ id: it.id, name: it.name, category: it.category, cost_price: it.cost_price ?? '', price: it.price, stock_qty: String(it.stock_qty ?? 50), service_mode: it.service_mode || 'BOTH', variants_text: vText, file: null });
  }
  const sale = orders.filter(o => o.status !== 'CANCELLED').reduce((s, o) => s + Number(o.total || 0), 0);
  const profit = orders.filter(o => o.status !== 'CANCELLED').reduce((s, o) => s + Number(o.total_profit || 0), 0);
  const inp = { padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 };

  return h('div', null,
    h('button', {
      type: 'button', onClick: async () => { const { data } = await supabase.auth.getSession(); if (data?.session) setOpen(true); else alert('Please login with Staff Email & Password first!'); },
      style: { position: 'fixed', bottom: 16, right: 16, zIndex: 9999, background: '#14532d', color: '#fff', border: '2px solid #22c55e', borderRadius: 999, padding: '10px 16px', fontWeight: 700, fontSize: 13, boxShadow: '0 8px 20px rgba(0,0,0,0.3)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }
    },
      h('span', { style: { width: 9, height: 9, borderRadius: '50%', background: online ? '#4ade80' : '#f59e0b' } }),
      'Pure Veg POS • Dine-In/Delivery • Profit'
    ),
    open && h('div', { style: { position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.72)', overflowY: 'auto', padding: 12 } },
      h('div', { style: { maxWidth: 940, margin: '8px auto', background: '#fff', color: '#111', borderRadius: 16, padding: 18 } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5e7eb', paddingBottom: 10 } },
          h('h2', { style: { margin: 0, fontSize: 17, color: '#14532d' } }, 'Italian Hub — 100% Pure Veg Commercial POS'),
          h('button', { type: 'button', onClick: () => setOpen(false), style: { background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontWeight: 700, cursor: 'pointer' } }, 'Close')
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, margin: '12px 0' } },
          h('div', { style: { background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 10 } }, h('small', null, 'TODAY SALE'), h('div', { style: { fontSize: 19, fontWeight: 800 } }, '₹' + sale)),
          h('div', { style: { background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 10 } }, h('small', null, 'NET PROFIT'), h('div', { style: { fontSize: 19, fontWeight: 800, color: '#15803d' } }, '₹' + profit)),
          h('div', { style: { background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 10 } }, h('small', null, 'TODAY ORDERS'), h('div', { style: { fontSize: 19, fontWeight: 800 } }, orders.length))
        ),
        h('form', { onSubmit: handleSave, style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, background: '#f8fafc', padding: 12, borderRadius: 12, marginBottom: 14 } },
          h('input', { placeholder: 'Dish Name *', required: true, value: form.name, onChange: e => setForm({ ...form, name: e.target.value }), style: inp }),
          h('input', { placeholder: 'Category (Pizza/Meal)', value: form.category, onChange: e => setForm({ ...form, category: e.target.value }), style: inp }),
          h('select', { value: form.service_mode, onChange: e => setForm({ ...form, service_mode: e.target.value }), style: { ...inp, fontWeight: 700 } },
            h('option', { value: 'BOTH' }, 'Both (Dine-In & Delivery)'),
            h('option', { value: 'DINE_IN_ONLY' }, 'Dine-In Only (Sirf Baith Ke)'),
            h('option', { value: 'DELIVERY_ONLY' }, 'Delivery / Takeaway Only')
          ),
          h('input', { type: 'number', placeholder: 'Cost Price ₹', value: form.cost_price, onChange: e => setForm({ ...form, cost_price: e.target.value }), style: inp }),
          h('input', { type: 'number', placeholder: 'Sell Price ₹ *', required: true, value: form.price, onChange: e => setForm({ ...form, price: e.target.value }), style: inp }),
          h('input', { type: 'number', placeholder: 'Stock Qty *', required: true, value: form.stock_qty, onChange: e => setForm({ ...form, stock_qty: e.target.value }), style: inp }),
          h('input', { placeholder: 'Sizes (Regular:0, Medium:80, Large:150)', value: form.variants_text, onChange: e => setForm({ ...form, variants_text: e.target.value }), style: { ...inp, gridColumn: 'span 2' } }),
          h('input', { type: 'file', accept: 'image/*', onChange: e => setForm({ ...form, file: e.target.files[0] }), style: { padding: 6, fontSize: 12 } }),
          h('button', { type: 'submit', disabled: saving, style: { background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: 10, fontWeight: 700, cursor: 'pointer' } }, saving ? 'Saving...' : form.id ? 'Update Dish' : '+ Add Pure Veg Dish')
        ),
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } },
          h('div', { style: { maxHeight: 300, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 10, padding: 8 } },
            h('h4', { style: { margin: '0 0 8px' } }, 'Menu Rules (' + items.length + ')'),
            items.map(it => h('div', { key: it.id, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 } },
              h('div', null, h('strong', null, it.name), ' — ₹' + it.price, h('br'), h('span', { style: { background: it.service_mode === 'DINE_IN_ONLY' ? '#fef3c7' : '#dcfce7', padding: '1px 5px', borderRadius: 4, fontWeight: 700 } }, it.service_mode || 'BOTH'), ' • Stock: ', h('strong', null, it.stock_qty ?? 50)),
              h('button', { type: 'button', onClick: () => editItem(it), style: { padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', cursor: 'pointer' } }, 'Edit')
            ))
          ),
          h('div', { style: { maxHeight: 300, overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: 10, padding: 8 } },
            h('h4', { style: { margin: '0 0 8px' } }, 'Live Orders & Bill Print'),
            orders.map(o => h('div', { key: o.id, style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 } },
              h('div', null, h('strong', null, '#' + o.token_number), ' • ' + o.customer_name + ' (' + o.order_type + ')', h('br'), '₹' + o.total + ' • ' + o.payment_mode),
              h('button', { type: 'button', onClick: () => printThermalReceipt(o), style: { background: '#111827', color: '#fff', border: 'none', borderRadius: 6, padding: '5px 9px', cursor: 'pointer' } }, 'Print')
            ))
          )
        )
      )
    )
  );
}
