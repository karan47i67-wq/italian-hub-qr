import React, { useEffect, useState } from 'react';
const U = 'https://' + 'cfiyprmkooojfnwirzjr.supabase.co';
const K = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f';
const L = 'ih_store_promo_v1';
const h = React.createElement;
function compressImg(file, cb) {
  const r = new FileReader();
  r.onload = (ev) => { const im = new Image(); im.onload = () => { const sc = im.width > 900 ? 900 / im.width : 1; const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.78)); }; im.src = ev.target.result; };
  r.readAsDataURL(file);
}
export function CustomerPromoBanner() {
  const [p, setP] = useState(() => { try { return JSON.parse(localStorage.getItem(L) || 'null'); } catch { return null; } });
  useEffect(() => { const ld = () => fetch(U + '/rest/v1/store_promo?id=eq.1&select=*', { headers: { apikey: K } }).then(r => r.ok ? r.json() : null).then(d => { if (d?.[0]) { setP(d[0]); localStorage.setItem(L, JSON.stringify(d[0])); } }).catch(() => {}); ld(); const iv = setInterval(ld, 8000); return () => clearInterval(iv); }, []);
  if (!p || !p.active || (!p.title && !p.subtitle && !p.image_data)) return null;
  return h('div', { style: { margin: '12px 16px 4px', borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(135deg,#ECFDF5,#DCFCE7)', border: '1.5px solid #22C55E', boxShadow: '0 6px 20px rgba(22,163,74,0.14)' } },
    p.image_data ? h('img', { src: p.image_data, alt: 'Offer', style: { width: '100%', maxHeight: 230, objectFit: 'cover', display: 'block' } }) : null,
    (p.title || p.subtitle) ? h('div', { style: { padding: '12px 14px' } }, h('span', { style: { display: 'inline-block', fontSize: 10.5, fontWeight: 900, padding: '2px 8px', borderRadius: 999, background: '#16A34A', color: '#0F172A', marginBottom: 4 } }, "📢 TODAY'S OFFER"), p.title ? h('div', { style: { fontSize: 16, fontWeight: 900, color: '#0F172A' } }, p.title) : null, p.subtitle ? h('div', { style: { fontSize: 13, color: '#334155', marginTop: 3, fontWeight: 600 } }, p.subtitle) : null) : null
  );
}
export function StaffPromoManager({ onToast }) {
  const [active, setActive] = useState(false), [title, setTitle] = useState(''), [subtitle, setSubtitle] = useState(''), [img, setImg] = useState(''), [saving, setSaving] = useState(false);
  useEffect(() => { fetch(U + '/rest/v1/store_promo?id=eq.1&select=*', { headers: { apikey: K } }).then(r => r.ok ? r.json() : null).then(d => { if (d?.[0]) { setActive(Boolean(d[0].active)); setTitle(d[0].title || ''); setSubtitle(d[0].subtitle || ''); setImg(d[0].image_data || ''); } }).catch(() => {}); }, []);
  const save = async (nxAct = active, nxImg = img) => {
    setSaving(true);
    const body = { id: 1, active: Boolean(nxAct), title: title.trim(), subtitle: subtitle.trim(), image_data: nxImg, updated_at: new Date().toISOString() };
    try { localStorage.setItem(L, JSON.stringify(body)); } catch (_) {}
    try { await fetch(U + '/rest/v1/store_promo?on_conflict=id', { method: 'POST', headers: { apikey: K, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(body) }); onToast?.(nxAct ? '📢 Live Offer Banner is NOW ON!' : '⏸️ Offer Banner OFF'); } finally { setSaving(false); }
  };
  const inp = { width: '100%', padding: 10, borderRadius: 10, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 14, marginBottom: 8 };
  return h('div', { style: { background: '#1E293B', border: '1.5px solid #334155', color: '#F8FAFC', borderRadius: 16, padding: 16, marginBottom: 16 } },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' } },
      h('div', null, h('strong', { style: { fontSize: 16, color: '#0F172A' } }, '📢 Customer Page Offer / Ad Banner'), h('div', { style: { fontSize: 12, color: '#475569' } }, 'Upload photo or write offer — shows live on Customer Menu')),
      h('button', { type: 'button', onClick: () => { const nx = !active; setActive(nx); save(nx, img); }, style: { padding: '8px 14px', borderRadius: 10, border: 'none', fontWeight: 900, cursor: 'pointer', background: active ? '#16A34A' : '#334155', color: '#FFFFFF' } }, active ? '🟢 Banner: ON' : '⚫ Banner: OFF')
    ),
    h('input', { placeholder: 'Offer Headline (e.g. 🔥 Buy 1 Large Pizza, Get 1 Free!)', value: title, onChange: e => setTitle(e.target.value), style: inp }),
    h('input', { placeholder: 'Offer Details (e.g. Valid today on Dine-in & Takeaway)', value: subtitle, onChange: e => setSubtitle(e.target.value), style: inp }),
    h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 } },
      h('label', { style: { padding: '9px 12px', borderRadius: 10, background: '#0F172A', border: '1px solid #334155', color: '#38BDF8', fontWeight: 800, fontSize: 13, cursor: 'pointer' } }, '📸 Choose Offer / Ad Photo', h('input', { type: 'file', accept: 'image/*', style: { display: 'none' }, onChange: e => { const f = e.target.files?.[0]; if (f) compressImg(f, b => setImg(b)); } })),
      img ? h('button', { type: 'button', onClick: () => setImg(''), style: { padding: '9px 12px', borderRadius: 10, background: '#381414', border: '1px solid #6E2626', color: '#B91C1C', fontWeight: 800, fontSize: 12, cursor: 'pointer' } }, '🗑️ Remove Photo') : null
    ),
    img ? h('img', { src: img, alt: 'Preview', style: { width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 10, marginBottom: 10, border: '1px solid #CBD5E1' } }) : null,
    h('button', { type: 'button', disabled: saving, onClick: () => save(active, img), className: 'btn btn-ready w-full' }, saving ? 'Publishing...' : '✓ Save & Publish Offer Banner')
  );
}
