import React, { useEffect, useState } from 'react';
import { rupee } from '../lib/format.js';
const U = 'https://supabase.co', K = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f', L = 'ih_khata_v1', h = React.createElement;
export default function KhataBookTab({ onToast }) {
  const [rows, setRows] = useState(() => { try { return JSON.parse(localStorage.getItem(L) || '[]'); } catch { return []; } });
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [tp, setTp] = useState('UDHAAR'), [amt, setAmt] = useState(''), [note, setNote] = useState(''), [q, setQ] = useState('');
  useEffect(() => { fetch(U + '/rest/v1/khata_entries?select=*&order=created_at.desc&limit=500', { headers: { apikey: K } }).then(r => r.ok ? r.json() : null).then(d => { if (Array.isArray(d)) { setRows(d); localStorage.setItem(L, JSON.stringify(d)); } }).catch(() => {}); }, []);
  const save = async (e) => {
    e.preventDefault(); const cn = name.trim(), cp = phone.replace(/\D/g, '').slice(0, 10), a = Math.round(Number(amt));
    if (cn.length < 2 || cp.length !== 10 || a <= 0) { onToast?.('Enter Name, 10-digit Phone & Amount'); return; }
    const p = { customer_name: cn, phone: cp, entry_type: tp, amount: a, note: note.trim() };
    let row = { ...p, id: String(Date.now()), created_at: new Date().toISOString() };
    try { const r = await fetch(U + '/rest/v1/khata_entries', { method: 'POST', headers: { apikey: K, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(p) }); if (r.ok) { const j = await r.json(); if (j?.[0]) row = j[0]; } } catch (_) {}
    const nx = [row, ...rows]; setRows(nx); localStorage.setItem(L, JSON.stringify(nx)); setName(''); setPhone(''); setAmt(''); setNote(''); onToast?.('✓ Saved to KhataBook');
  };
  const del = async (id) => { if (!window.confirm('Delete entry?')) return; const nx = rows.filter(x => x.id !== id); setRows(nx); localStorage.setItem(L, JSON.stringify(nx)); try { await fetch(U + '/rest/v1/khata_entries?id=eq.' + id, { method: 'DELETE', headers: { apikey: K } }); } catch (_) {} };
  const ud = rows.filter(x => x.entry_type === 'UDHAAR').reduce((s, x) => s + Number(x.amount || 0), 0);
  const jm = rows.filter(x => x.entry_type !== 'UDHAAR').reduce((s, x) => s + Number(x.amount || 0), 0);
  const fl = rows.filter(x => !q.trim() || (x.customer_name + x.phone + x.note).toLowerCase().includes(q.trim().toLowerCase()));
  const inp = { padding: 11, borderRadius: 10, border: '1px solid #475569', background: '#0F172A', color: '#fff', fontSize: 14 };
  return h('main', { className: 'orders-wrap', style: { maxWidth: 860, margin: '0 auto' } },
    h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 } },
      h('div', { style: { background: 'rgba(239,68,68,0.14)', border: '1.5px solid #EF4444', borderRadius: 14, padding: 14 } }, h('div', { style: { fontSize: 12, fontWeight: 800, color: '#FCA5A5' } }, '🔴 TOTAL UDHAAR'), h('div', { style: { fontSize: 22, fontWeight: 900, color: '#F87171' } }, rupee(ud))),
      h('div', { style: { background: 'rgba(34,197,94,0.14)', border: '1.5px solid #22C55E', borderRadius: 14, padding: 14 } }, h('div', { style: { fontSize: 12, fontWeight: 800, color: '#86EFAC' } }, '🟢 EXTRA JAMA'), h('div', { style: { fontSize: 22, fontWeight: 900, color: '#4ADE80' } }, rupee(jm)))
    ),
    h('form', { onSubmit: save, style: { background: '#1E293B', border: '1px solid #334155', borderRadius: 16, padding: 16, marginBottom: 14 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 } },
        h('button', { type: 'button', onClick: () => setTp('UDHAAR'), style: { padding: 10, borderRadius: 10, border: tp === 'UDHAAR' ? '2px solid #EF4444' : '1px solid #475569', background: tp === 'UDHAAR' ? 'rgba(239,68,68,0.25)' : '#0F172A', color: '#FCA5A5', fontWeight: 900 } }, '🔴 Udhaar / Baaki'),
        h('button', { type: 'button', onClick: () => setTp('ADVANCE'), style: { padding: 10, borderRadius: 10, border: tp === 'ADVANCE' ? '2px solid #22C55E' : '1px solid #475569', background: tp === 'ADVANCE' ? 'rgba(34,197,94,0.25)' : '#0F172A', color: '#86EFAC', fontWeight: 900 } }, '🟢 Extra Jama')
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 } },
        h('input', { placeholder: 'Customer Name *', value: name, onChange: e => setName(e.target.value), required: true, style: inp }),
        h('input', { placeholder: '10-Digit Phone *', maxLength: 10, value: phone, onChange: e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)), required: true, style: inp })
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, marginBottom: 10 } },
        h('input', { type: 'number', min: 1, placeholder: 'Amount ₹ *', value: amt, onChange: e => setAmt(e.target.value), required: true, style: inp }),
        h('input', { placeholder: 'Order # / Note', value: note, onChange: e => setNote(e.target.value), style: inp })
      ),
      h('button', { type: 'submit', className: 'btn btn-ready w-full' }, '✓ Save Khata Entry')
    ),
    h('input', { placeholder: '🔍 Search Name or Phone...', value: q, onChange: e => setQ(e.target.value), style: { ...inp, width: '100%', marginBottom: 12 } }),
    fl.map(x => h('div', { key: x.id, style: { background: '#1E293B', border: '1px solid #334155', borderRadius: 12, padding: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
      h('div', null, h('strong', { style: { color: '#fff' } }, x.customer_name + ' · 📞 ' + x.phone), x.note ? h('div', { style: { color: '#CBD5E1', fontSize: 13 } }, '📝 ' + x.note) : null, h('div', { style: { color: '#94A3B8', fontSize: 11 } }, '🕒 ' + new Date(x.created_at).toLocaleString('en-IN'))),
      h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } }, h('strong', { style: { color: x.entry_type === 'UDHAAR' ? '#F87171' : '#4ADE80', fontSize: 16 } }, (x.entry_type === 'UDHAAR' ? '-' : '+') + rupee(x.amount)), h('button', { type: 'button', onClick: () => del(x.id), style: { padding: '6px 9px', borderRadius: 8, background: '#0F172A', color: '#FCA5A5', border: '1px solid #475569' } }, '🗑️'))
    ))
  );
}
