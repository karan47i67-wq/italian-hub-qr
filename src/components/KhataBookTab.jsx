import React, { useEffect, useState } from 'react';
import { rupee } from '../lib/format.js';
const U = 'https://' + 'cfiyprmkooojfnwirzjr.supabase.co';
const K = 'sb_publishable_bX1RRryw6x7I_ryRpVUZbA_sHBHRZ9f';
const L = 'ih_khata_v1';
const h = React.createElement;

export default function KhataBookTab({ onToast }) {
  const [rows, setRows] = useState(() => { try { return JSON.parse(localStorage.getItem(L) || '[]'); } catch { return []; } });
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [tp, setTp] = useState('UDHAAR'), [amt, setAmt] = useState(''), [note, setNote] = useState(''), [q, setQ] = useState('');

  useEffect(() => {
    fetch(U + '/rest/v1/khata_entries?select=*&order=created_at.desc&limit=500', { headers: { apikey: K } })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (Array.isArray(d)) { setRows(d); try { localStorage.setItem(L, JSON.stringify(d)); } catch (_) {} } })
      .catch(() => {});
  }, []);

  const save = (e) => {
    e.preventDefault();
    const cn = name.trim(), cp = phone.replace(/\D/g, '').slice(0, 10), a = Math.round(Number(amt));
    if (cn.length < 2 || cp.length !== 10 || a <= 0) { onToast?.('Enter Name, 10-digit Phone & Amount'); return; }
    const tempId = 'tmp_' + Date.now();
    const p = { customer_name: cn, phone: cp, entry_type: tp, amount: a, note: note.trim() };
    const optimisticRow = { ...p, id: tempId, created_at: new Date().toISOString() };
    const nx = [optimisticRow, ...rows];
    setRows(nx);
    try { localStorage.setItem(L, JSON.stringify(nx)); } catch (_) {}
    setName(''); setPhone(''); setAmt(''); setNote('');
    onToast?.(tp === 'UDHAAR' ? '🔴 ₹' + a + ' Udhaar added!' : '🟢 ₹' + a + ' Extra Jama added!');

    fetch(U + '/rest/v1/khata_entries', {
      method: 'POST',
      headers: { apikey: K, 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(p)
    }).then(r => (r.ok ? r.json() : null)).then(j => {
      if (Array.isArray(j) && j[0]) {
        setRows(prev => {
          const updated = prev.map(item => (item.id === tempId ? j[0] : item));
          try { localStorage.setItem(L, JSON.stringify(updated)); } catch (_) {}
          return updated;
        });
      }
    }).catch(() => {});
  };

  const del = (id) => {
    if (!window.confirm('Delete this entry permanently?')) return;
    const nx = rows.filter(x => x.id !== id);
    setRows(nx);
    try { localStorage.setItem(L, JSON.stringify(nx)); } catch (_) {}
    onToast?.('🗑️ Entry deleted');
    if (!String(id).startsWith('tmp_')) {
      fetch(U + '/rest/v1/khata_entries?id=eq.' + id, { method: 'DELETE', headers: { apikey: K } }).catch(() => {});
    }
  };

  const ud = rows.filter(x => x.entry_type === 'UDHAAR').reduce((s, x) => s + Number(x.amount || 0), 0);
  const jm = rows.filter(x => x.entry_type !== 'UDHAAR').reduce((s, x) => s + Number(x.amount || 0), 0);
  const fl = rows.filter(x => !q.trim() || (x.customer_name + ' ' + x.phone + ' ' + x.note).toLowerCase().includes(q.trim().toLowerCase()));
  const inp = { padding: 11, borderRadius: 10, border: '1px solid #334155', background: '#0F172A', color: '#F8FAFC', fontSize: 14 };
  const isUdSel = tp === 'UDHAAR';

  return h('main', { className: 'orders-wrap', style: { maxWidth: 860, margin: '0 auto' } },
    h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 } },
      h('div', { style: { background: 'rgba(239,68,68,0.14)', border: '1.5px solid #EF4444', borderRadius: 14, padding: 14 } },
        h('div', { style: { fontSize: 12, fontWeight: 800, color: '#B91C1C' } }, '🔴 TOTAL UDHAAR (LENA HAI)'),
        h('div', { style: { fontSize: 22, fontWeight: 900, color: '#DC2626' } }, rupee(ud))
      ),
      h('div', { style: { background: 'rgba(34,197,94,0.14)', border: '1.5px solid #22C55E', borderRadius: 14, padding: 14 } },
        h('div', { style: { fontSize: 12, fontWeight: 800, color: '#15803D' } }, '🟢 EXTRA JAMA / ADVANCE'),
        h('div', { style: { fontSize: 22, fontWeight: 900, color: '#16A34A' } }, rupee(jm))
      )
    ),
    h('form', { onSubmit: save, style: { background: '#1E293B', border: '1px solid #334155', borderRadius: 16, padding: 16, marginBottom: 14 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 } },
        h('div', {
          role: 'button', tabIndex: 0, onClick: () => setTp('UDHAAR'),
          style: {
            padding: '12px 10px', borderRadius: 12, textAlign: 'center', cursor: 'pointer', fontWeight: 900, fontSize: 13.5,
            border: isUdSel ? '2.5px solid #EF4444' : '1.5px solid #CBD5E1',
            background: isUdSel ? '#991B1B' : '#0F172A',
            color: isUdSel ? '#FFFFFF' : '#E2E8F0',
            boxShadow: isUdSel ? '0 4px 14px rgba(239,68,68,0.35)' : 'none'
          }
        }, (isUdSel ? '✓ ' : '') + '🔴 Udhaar / Baaki'),
        h('div', {
          role: 'button', tabIndex: 0, onClick: () => setTp('ADVANCE'),
          style: {
            padding: '12px 10px', borderRadius: 12, textAlign: 'center', cursor: 'pointer', fontWeight: 900, fontSize: 13.5,
            border: !isUdSel ? '2.5px solid #22C55E' : '1.5px solid #CBD5E1',
            background: !isUdSel ? '#15803D' : '#0F172A',
            color: !isUdSel ? '#FFFFFF' : '#E2E8F0',
            boxShadow: !isUdSel ? '0 4px 14px rgba(34,197,94,0.35)' : 'none'
          }
        }, (!isUdSel ? '✓ ' : '') + '🟢 Extra Jama')
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 } },
        h('input', { placeholder: 'Customer Name *', value: name, onChange: e => setName(e.target.value), required: true, style: inp }),
        h('input', { placeholder: '10-Digit Phone *', maxLength: 10, value: phone, onChange: e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)), required: true, style: inp })
      ),
      h('div', { style: { display: 'grid', gridTemplateColumns: '130px 1fr', gap: 8, marginBottom: 10 } },
        h('input', { type: 'number', min: 1, placeholder: 'Amount ₹ *', value: amt, onChange: e => setAmt(e.target.value), required: true, style: inp }),
        h('input', { placeholder: 'Order # / Note (e.g. Token #5 Pizza ₹100 baaki)', value: note, onChange: e => setNote(e.target.value), style: inp })
      ),
      h('button', { type: 'submit', className: 'btn btn-ready w-full', style: { background: isUdSel ? '#DC2626' : '#16A34A', color: '#FFFFFF', fontWeight: 900 } },
        isUdSel ? '🔴 Save Udhaar / Baaki Entry' : '🟢 Save Extra Jama Entry'
      )
    ),
    h('input', { placeholder: '🔍 Search Name or Phone...', value: q, onChange: e => setQ(e.target.value), style: { ...inp, width: '100%', marginBottom: 12 } }),
    fl.map(x => {
      const isU = x.entry_type === 'UDHAAR';
      return h('div', { key: x.id, style: { background: '#1E293B', border: '1.5px solid ' + (isU ? 'rgba(239,68,68,0.5)' : 'rgba(34,197,94,0.5)'), borderRadius: 12, padding: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
        h('div', null,
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            h('strong', { style: { color: '#F8FAFC' } }, x.customer_name + ' · 📞 ' + x.phone),
            h('span', { style: { fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: isU ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)', color: isU ? '#FCA5A5' : '#86EFAC' } }, isU ? '🔴 UDHAAR' : '🟢 JAMA')
          ),
          x.note ? h('div', { style: { color: '#CBD5E1', fontSize: 13, marginTop: 3 } }, '📝 ' + x.note) : null,
          h('div', { style: { color: '#94A3B8', fontSize: 11, marginTop: 3 } }, '🕒 ' + new Date(x.created_at).toLocaleString('en-IN'))
        ),
        h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
          h('strong', { style: { color: isU ? '#F87171' : '#4ADE80', fontSize: 16 } }, (isU ? '-' : '+') + rupee(x.amount)),
          h('button', { type: 'button', onClick: () => del(x.id), style: { padding: '6px 9px', borderRadius: 8, background: '#0F172A', color: '#F87171', border: '1px solid #334155', cursor: 'pointer' } }, '🗑️')
        )
      );
    })
  );
}
