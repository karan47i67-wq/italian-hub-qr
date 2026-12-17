import React, { useEffect, useState } from 'react';
const U = 'https://' + 'cfiyprmkooojfnwirzjr.supabase.co';
const K = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f';
const L = 'ih_store_promo_v1';
const h = React.createElement;

function compressImg(file, cb) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 900;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', 0.78));
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

export function CustomerPromoBanner() {
  const [promo, setPromo] = useState(() => { try { return JSON.parse(localStorage.getItem(L) || 'null'); } catch { return null; } });
  useEffect(() => {
    const load = () => fetch(U + '/rest/v1/store_promo?id=eq.1&select=*', { headers: { apikey: K } })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (Array.isArray(d) && d[0]) { setPromo(d[0]); try { localStorage.setItem(L, JSON.stringify(d[0])); } catch (_) {} } })
      .catch(() => {});
    load();
    const iv = setInterval(load, 8000);
    return () => clearInterval(iv);
  }, []);
  if (!promo || !promo.active || (!promo.title && !promo.subtitle && !promo.image_data)) return null;
  return h('div', { style: { margin: '12px 16px 4px', borderRadius: 16, overflow: 'hidden', background: 'linear-gradient(135deg, #ECFDF5 0%, #DCFCE7 100%)', border: '1.5px solid #22C55E', boxShadow: '0 6px 20px rgba(22,163,74,0.14)' } },
    promo.image_data ? h('img', { src: promo.image_data, alt: promo.title || 'Special Offer', style: { width: '100%', maxHeight: 230, objectFit: 'cover', display: 'block' } }) : null,
    (promo.title || promo.subtitle) ? h('div', { style: { padding: '12px 14px' } },
      h('span', { style: { display: 'inline-block', fontSize: 10.5, fontWeight: 900, letterSpacing: '0.06em', padding: '2px 8px', borderRadius: 999, background: '#16A34A', color: '#fff', marginBottom: 4 } }, '📢 TODAY\'S OFFER'),
      promo.title ? h('div', { style: { fontSize: 16, fontWeight: 900, color: '#0F172A', lineHeight: 1.25 } }, promo.title) : null,
      promo.subtitle ? h('div', { style: { fontSize: 13, color: '#334155', marginTop: 3, fontWeight: 600 } }, promo.subtitle) : null
    ) : null
  );
}

export function StaffPromoManager({ onToast }) {
  const [active, setActive] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [imgData, setImgData] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(U + '/rest/v1/store_promo?id=eq.1&select=*', { headers: { apikey: K } })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (Array.isArray(d) && d[0]) {
          setActive(Boolean(d[0].active));
          setTitle(d[0].title || '');
          setSubtitle(d[0].subtitle || '');
          setImgData(d[0].image_data || '');
        }
      }).catch(() => {});
  }, []);

  const savePromo = async (nextActive = active, nextImg = imgData) => {
    setSaving(true);
    const payload = { id: 1, active: Boolean(nextActive), title: title.trim(), subtitle: subtitle.trim(), image_data: nextImg, updated_at: new Date().toISOString() };
    try { localStorage.setItem(L, JSON.stringify(payload)); } catch (_) {}
    try {
      await fetch(U + '/rest/v1/store_promo?on_conflict=id', {
        method: 'POST',
        headers: { apikey: K, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify(payload)
      });
      onToast?.(nextActive ? '📢 Live Offer Banner is NOW ON for Customers!' : '⏸️ Offer Banner turned OFF');
    } finally { setSaving(false); }
  };

  const inp = { width: '100%', padding: 10, borderRadius: 10, border: '1px solid #475569', background: '#0F172A', color: '#fff', fontSize: 14, marginBottom: 8 };
  return h('div', { style: { background: '#1E293B', border: '1.5px solid #334155', borderRadius: 16, padding: 16, marginBottom: 16 } },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' } },
      h('div', null, h('strong', { style: { fontSize: 16, color: '#F8FAFC' } }, '📢 Customer Page Offer / Ad Banner'), h('div', { style: { fontSize: 12, color: '#94A3B8' } }, 'Upload photo or write offer text — shows live at top of Customer Menu')),
      h('button', { type: 'button', onClick: () => { const nx = !active; setActive(nx); savePromo(nx, imgData); }, style: { padding: '8px 14px', borderRadius: 10, border: 'none', fontWeight: 900, cursor: 'pointer', background: active ? '#16A34A' : '#475569', color: '#fff' } }, active ? '🟢 Banner: ON (Live)' : '⚫ Banner: OFF')
    ),
    h('input', { placeholder: 'Offer Headline (e.g. 🔥 Buy 1 Large Pizza, Get 1 Free!)', value: title, onChange: e => setTitle(e.target.value), style: inp }),
    h('input', { placeholder: 'Offer Details (e.g. Valid today on Dine-in & Takeaway)', value: subtitle, onChange: e => setSubtitle(e.target.value), style: inp }),
    h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 } },
      h('label', { style: { padding: '9px 12px', borderRadius: 10, background: '#0F172A', border: '1px solid #475569', color: '#38BDF8', fontWeight: 800, fontSize: 13, cursor: 'pointer' } },
        '📸 Choose Offer / Ad Photo',
        h('input', { type: 'file', accept: 'image/*', style: { display: 'none' }, onChange: e => { const f = e.target.files?.[0]; if (f) compressImg(f, b64 => setImgData(b64)); } })
      ),
      imgData ? h('button', { type: 'button', onClick: () => setImgData(''), style: { padding: '9px 12px', borderRadius: 10, background: '#381414', border: '1px solid #6E2626', color: '#FCA5A5', fontWeight: 800, fontSize: 12, cursor: 'pointer' } }, '🗑️ Remove Photo') : null
    ),
    imgData ? h('img', { src: imgData, alt: 'Preview', style: { width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 10, marginBottom: 10, border: '1px solid #475569' } }) : null,
    h('button', { type: 'button', disabled: saving, onClick: () => savePromo(active, imgData), className: 'btn btn-ready w-full' }, saving ? 'Publishing...' : '✓ Save & Publish Offer Banner')
  );
}
