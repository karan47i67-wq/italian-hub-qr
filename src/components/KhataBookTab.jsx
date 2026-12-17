import React, { useEffect, useMemo, useState } from 'react';
import { rupee } from '../lib/format.js';
const SB_URL = 'https://supabase.co';
const SB_KEY = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f';
const LOCAL_KEY = 'ih_khatabook_entries_v1';
const h = React.createElement;
function fmtDT(iso) { try { return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }); } catch { return ''; } }
export default function KhataBookTab({ onToast }) {
  const [entries, setEntries] = useState(() => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch { return []; } });
  const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [entryType, setEntryType] = useState('UDHAAR'); const [amount, setAmount] = useState('');
  const [note, setNote] = useState(''); const [search, setSearch] = useState(''); const [saving, setSaving] = useState(false);
  useEffect(() => { fetch(SB_URL + '/rest/v1/khata_entries?select=*&order=created_at.desc&limit=500', { headers: { apikey: SB_KEY } }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (Array.isArray(d)) { setEntries(d); try { localStorage.setItem(LOCAL_KEY, JSON.stringify(d)); } catch (_) {} } }).catch(() => {}); }, []);
  const addEntry = async (e) => {
    e.preventDefault(); const cn = name.trim(); const cp = phone.replace(/\D/g, '').slice(0, 10); const amt = Math.round(Number(amount));
    if (cn.length < 2) { onToast?.('Enter customer name'); return; }
    if (cp.length !== 10) { onToast?.('Enter 10-digit phone number'); return; }
    if (!amt || amt <= 0) { onToast?.('Enter valid amount'); return; }
    setSaving(true);
    const p = { customer_name: cn, phone: cp, entry_type: entryType, amount: amt, note: note.trim() };
    try {
      const r = await fetch(SB_URL + '/rest/v1/khata_entries', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(p) });
      let row = { ...p, id: String(Date.now()), created_at: new Date().toISOString() };
      if (r.ok) { const j = await r.json(); if (Array.isArray(j) && j[0]) row = j[0]; }
      const nx = [row, ...entries]; setEntries(nx); try { localStorage.setItem(LOCAL_KEY, JSON.stringify(nx)); } catch (_) {}
      setName(''); setPhone(''); setAmount(''); setNote('');
      onToast?.(entryType === 'UDHAAR' ? '🔴 ₹' + amt + ' Udhaar saved' : '🟢 ₹' + amt + ' Jama saved');
    } finally { setSaving(false); }
  };
  const delEntry = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    const nx = entries.filter((x) => x.id !== id); setEntries(nx); try { localStorage.setItem(LOCAL_KEY, JSON.stringify(nx)); } catch (_) {}
    try { await fetch(SB_URL + '/rest/v1/khata_entries?id=eq.' + id, { method: 'DELETE', headers: { apikey: SB_KEY } }); } catch (_) {}
    onToast?.('🗑️ Deleted');
  };
  const totals = useMemo(() => { let u = 0, a = 0; entries.forEach((it) => { if (it.entry_type === 'UDHAAR') u += Number(it.amount || 0); else a += Number(it.amount || 0); }); return { u, a }; }, [entries]);
  const list = useMemo(() => { const q = search.trim().toLowerCase(); return q ? entries.filter((it) => String(it.customer_name || '').toLowerCase().includes(q) || String(it.phone || '').includes(q) || String(it.note || '').toLowerCase().includes(q)) : entries; }, [entries, search]);
  const inp = { padding: 11, borderRadius: 10, border: '1px solid #475569', background: '#0F172A', color: '#FFFFFF', fontSize: 14 };
  return h('main', { className: 'staff-main', style: { maxWidth: 880, margin: '0 auto', paddingBottom: 40 } },
    h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 } },
      h('div', { style: { background: 'rgba(239,68,68,0.14)', border: '1.5px solid #EF4444', borderRadius: 14, padding: 14 } }, h('div', { style: { fontSize: 12, fontWeight: 800, color: '#FCA5A5' } }, '🔴 TOTAL UDHAAR'), h('div', { style: { fontSize: 22, fontWeight: 900, color: '#F87171', marginTop: 4 } }, rupee(totals.u))),
      h('div', { style: { background: 'rgba(34,197,94,0.14)', border: '1.5px solid #22C55E', borderRadius: 14, padding: 14 } }, h('div', { style: { fontSize: 12, fontWeight: 800, color: '#86EFAC' } }, '🟢 EXTRA JAMA'), h('div', { style: { fontSize: 22, fontWeight: 900, color: '#4ADE80', marginTop: 4 } }, rupee(totals.a)))
    ),
    h('form', { onSubmit: addEntry, style: { background: '#1E293B', border: '1px solid #334155', borderRadius: 16, padding: 16, marginBottom: 16 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 } },
        h('button', { type: 'button', onClick: () => setEntryType('UDHAAR'), style: { padding: 11, borderRadius: 12, border: entryType === 'UDHAAR' ? '2px solid #EF4444' : '1px solid #475569', background: entryType === 'UDHAAR' ? 'rgba(239,68,68,0.25)' : '#0F172A', color: entryType === 'UDHAAR' ? '#FCA5A5' : '#CBD5E1', fontWeight: 900, cursor: 'pointer' } }, '🔴 Udhaar / Baaki'),
        h('button', { type: 'button', onClick: () => setEntryType('ADVANCE'), style: { padding: 11, borderRadius: 12, border: entryType === 'ADVANCE' ? '2px solid #22C55E' : '1px solid #475569', background: entryType === 'ADVANCE' ? 'rgba(34,197,94,0.25)' : '#0F172A', color: entryType === 'ADVANCE' ? '#86EFAC' : '#CBD5E1', fontWeight: 900, cursor: 'pointer' } }, '🟢 Extra Jama')
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 } },
        h('input', { type: 'text', placeholder: 'Customer Name *', value: name, onChange: (e) => setName(e.target.value), required: true, style: inp }),
        h('input', { type: 'tel', inputMode: 'numeric', maxLength: 10, placeholder: '10-Digit Phone *', value: phone, onChange: (e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)), required: true, style: inp })
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '130px 1fr', gap: 10, marginBottom: 12 } },
        h('input', { type: 'number', min: '1', placeholder: 'Amount ₹ *', value: amount, onChange: (e) => setAmount(e.target.value), required: true, style: inp }),
        h('input', { type: 'text', placeholder: 'Order # / Note', value: note, onChange: (e) => setNote(e.target.value), style: inp })
      ),
      h('button', { type: 'submit', disabled: saving, className: 'btn btn-ready w-full', style: { padding: 12, fontWeight: 900 } }, saving ? 'Saving...' : '✓ Save Khata Entry')
    ),
    h('input', { type: 'search', placeholder: '🔍 Search Name or Phone...', value: search, onChange: (e) => setSearch(e.target.value), style: { ...inp, width: '100%', marginBottom: 12 } }),
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
      list.map((it) => {
        const u = it.entry_type === 'UDHAAR';
        return h('div', { key: it.id, style: { background: '#1E293B', border: '1.5px solid ' + (u ? 'rgba(239,68,68,0.45)' : 'rgba(34,197,94,0.45)'), borderRadius: 14, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 } },
          h('div', null,
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } }, h('strong', { style: { color: '#F8FAFC' } }, it.customer_name), it.phone ? h('a', { href: 'tel:' + it.phone, style: { color: '#38BDF8', fontSize: 12, fontWeight: 700 } }, '📞 ' + it.phone) : null),
            it.note ? h('div', { style: { color: '#E2E8F0', fontSize: 13, marginTop: 4 } }, '📝 ' + it.note) : null,
            h('div', { style: { color: '#94A3B8', fontSize: 11, marginTop: 4 } }, '🕒 ' + fmtDT(it.created_at))
          ),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            h('strong', { style: { fontSize: 17, color: u ? '#F87171' : '#4ADE80' } }, (u ? '-' : '+') + rupee(it.amount)),
            h('button', { type: 'button', onClick: () => delEntry(it.id), style: { padding: '6px 9px', borderRadius: 8, border: '1px solid #475569', background: '#0F172A', color: '#FCA5A5', cursor: 'pointer' } }, '🗑️')
          )
        );
      })
    )
  );
}
