import KhataBookTab from '../components/KhataBookTab.jsx';
import { StaffPromoManager } from '../components/OfferBanner.jsx';
import KhataBookTab from '../components/KhataBookTab.jsx';
import { playStaffBell4x } from '../lib/sounds.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRPoster from '../components/QRPoster.jsx';
import * as api from '../lib/api.js';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { CATEGORIES } from '../lib/menu.js';
import { useActiveOrders, useMenu, useSettings } from '../lib/hooks.js';
import { RESTAURANT, rupee, slugify } from '../lib/format.js';

const AUTH_KEY = 'gf_staff_auth';
const LOCKOUT_KEY = 'gf_pin_lockout';

function useBell() {
  const ctxRef = useRef(null);

  const ensure = () => {
    if (!ctxRef.current) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    }
    return ctxRef.current;
  };

  const ring = async () => {
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') await ctx.resume();
    } catch {}
    const now = ctx.currentTime;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + i * 0.18;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  };

  return ring;
}

function PinGate({ onUnlock }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [checking, setChecking] = useState(false);

  const submitAuth = async (e) => {
    e.preventDefault();
    if (checking) return;
    setChecking(true);
    setErr('');
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (data?.session) {
          onUnlock();
          return;
        }
      } else {
        const ok = await api.verifyStaffPin(pin);
        if (ok) {
          onUnlock();
          return;
        }
        setErr('Incorrect offline PIN.');
      }
    } catch (error) {
      setErr(error?.message || 'Invalid email or password.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submitAuth}>
        <div className="gate-emoji" aria-hidden="true">🔐</div>
        <h2>Staff & Owner Login</h2>
        <p className="gate-sub">{RESTAURANT.name}</p>
        {isSupabaseConfigured ? (
          <>
            <input
              className="pin-input"
              style={{ fontSize: '15px', letterSpacing: 'normal', textAlign: 'left', marginBottom: '10px' }}
              type="email"
              autoComplete="email"
              placeholder="Staff Email (e.g. owner@italianhub.in)"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setErr(''); }}
              required
              disabled={checking}
              autoFocus
            />
            <input
              className="pin-input"
              style={{ fontSize: '15px', letterSpacing: 'normal', textAlign: 'left', marginBottom: '12px' }}
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setErr(''); }}
              required
              disabled={checking}
            />
          </>
        ) : (
          <input
            className="pin-input"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Offline PIN (1234)"
            value={pin}
            maxLength={8}
            onChange={(e) => { setPin(e.target.value); setErr(''); }}
            disabled={checking}
            autoFocus
          />
        )}
        {err && <p className="error-note">{err}</p>}
        <button type="submit" className="btn btn-gold w-full" disabled={checking}>
          {checking ? 'Signing in...' : 'Unlock Staff Panel'}
        </button>
      </form>
    </div>
  );
}

function timeAgo(iso) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return s + 's ago';
  const m = Math.floor(s / 60);
  return m + ' min ago';
}

function getGstConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem('gf_gst_config') || 'null');
    if (raw && typeof raw === 'object') return raw;
  } catch (_) {}
  return { enabled: false, rate: 5, gstin: '', fssai: '' };
}

function printTheItalianHubBill(order) {
  const cfg = getGstConfig();
  const subTotal = Math.round(Number(order.total) || 0);
  const rate = cfg.enabled ? (Number(cfg.rate) || 5) : 0;
  const gstAmt = cfg.enabled ? Math.round((subTotal * rate) / 100) : 0;
  const halfGst = (gstAmt / 2).toFixed(2);
  const grandTotal = subTotal + gstAmt;
  const items = Array.isArray(order.items) ? order.items : [];
  const dt = order.created_at ? new Date(order.created_at).toLocaleString('en-IN') : new Date().toLocaleString('en-IN');

  const rowsHtml = items.map((it) => {
    const qty = Number(it.qty) || 1;
    const pr = Math.round(Number(it.price) || 0);
    return `<tr>
      <td style="padding:3px 0">${String(it.name || '').replace(/</g, '&lt;')}</td>
      <td style="text-align:center">${qty}</td>
      <td style="text-align:right">₹${pr * qty}</td>
    </tr>`;
  }).join('');

  const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bill Token #${order.token_number || ''}</title>
  <style>
    body { font-family: 'Courier New', monospace; width: 280px; margin: 0 auto; padding: 10px; color: #000; font-size: 12px; }
    h2 { margin: 0; text-align: center; font-size: 16px; }
    .c { text-align: center; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    .tot { font-size: 14px; font-weight: bold; }
    @media print { @page { margin: 2mm; } }
  </style>
</head>
<body>
  <h2>THE ITALIAN HUB</h2>
  <div class="c">Rurka Kalan, Near YFC</div>
  <div class="c">Ph: 62843-50621</div>
  ${cfg.fssai ? `<div class="c">FSSAI: ${String(cfg.fssai).replace(/</g, '&lt;')}</div>` : ''}
  ${cfg.enabled && cfg.gstin ? `<div class="c"><strong>GSTIN: ${String(cfg.gstin).replace(/</g, '&lt;')}</strong></div>` : ''}
  <div class="line"></div>
  <div class="c"><strong>${cfg.enabled ? 'TAX INVOICE' : 'ORDER RECEIPT'}</strong></div>
  <div>Token: <strong>#${order.token_number || '-'}</strong> (${order.order_type === 'DELIVERY' ? 'HOME DELIVERY' : order.order_type === 'PACK' ? 'PACK' : 'EAT HERE'})</div>
  ${(() => { const m = String(order.customer_name || '').match(/^\[Table #([^\]]+)\]/i); return m ? `<div style="font-size:14px;font-weight:bold">TABLE: #${m[1]}</div>` : ''; })()}
  <div>Customer: ${String(order.customer_name || 'Guest').replace(/^\[Table #([^\]]+)\]\s*/i, '').replace(/</g, '&lt;')}</div>
  <div>Date: ${dt}</div>
  <div>Payment: ${order.payment_mode || 'COUNTER'} ${order.payment_verified ? '(PAID)' : ''}</div>
  <div class="line"></div>
  <table>
    <thead><tr><th style="text-align:left">Item</th><th>Qty</th><th style="text-align:right">Amt</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="line"></div>
  ${cfg.enabled ? `
    <div style="display:flex;justify-content:space-between"><span>Sub-Total:</span><span>₹${subTotal}</span></div>
    <div style="display:flex;justify-content:space-between"><span>CGST (${rate/2}%):</span><span>₹${halfGst}</span></div>
    <div style="display:flex;justify-content:space-between"><span>SGST (${rate/2}%):</span><span>₹${halfGst}</span></div>
  ` : ''}
  <div class="tot" style="display:flex;justify-content:space-between;margin-top:4px">
    <span>GRAND TOTAL:</span><span>₹${grandTotal}</span>
  </div>
  <div class="line"></div>
  <div class="c">Thank You! Visit Again 🙏</div>
</body>
</html>`;

  const oldFrame = document.getElementById('gf-print-frame');
  if (oldFrame) oldFrame.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'gf-print-frame';
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(receiptHtml);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (_) {}
    setTimeout(() => {
      try { iframe.remove(); } catch (_) {}
      window.focus();
    }, 1000);
  }, 150);
}

function OrderCard({ order, isNew, onReady, onComplete, onReject, onVerifyPayment }) {
  const isReady = order.status === 'READY';
  const isUpi = order.payment_mode === 'UPI';
  const isPaid = Boolean(order.payment_verified);
  const isOrderVerified = Boolean(order.order_verified || order.payment_verified);
  const [busy, setBusy] = useState(false);

  const rawCustName = String(order.customer_name || '');
  const tableMatch = rawCustName.match(/^\[Table #([^\]]+)\]\s*/i);
  const delivMatch = rawCustName.match(/^\[DELIVERY:\s*([^\]]+)\]\s*/i);
  const cardTableNo = tableMatch ? tableMatch[1] : '';
  const rawDeliv = delivMatch ? delivMatch[1] : '';
  const dParts = rawDeliv.split('| GPS:');
  const cardDelivAddr = dParts[0] ? dParts[0].trim() : '';
  const cardGpsUrl = dParts[1] ? dParts[1].trim() : '';
  const cleanCustName = tableMatch ? rawCustName.slice(tableMatch[0].length) : delivMatch ? rawCustName.slice(delivMatch[0].length) : rawCustName;
  const phoneMatch = cleanCustName.match(/(\d{10})/);
  const noteMatch = cleanCustName.match(/\[NOTE:\s*([^\]]+)\]/i);
  const cookNoteText = noteMatch ? noteMatch[1] : '';
  const displayCustName = cleanCustName.replace(/\s*\[NOTE:[^\]]+\]/i, '').trim();

  const printSlip = () => {
    const win = window.open('', '_blank', 'width=320,height=520');
    if (!win) return;
    const rows = (order.items || [])
      .map((c) => `<tr><td>${c.qty}x ${c.name}</td><td style="text-align:right">₹${c.qty * c.price}</td></tr>`)
      .join('');
    win.document.write(`
      <html><body style="font-family:monospace;padding:12px;width:260px">
        <h3 style="text-align:center;margin:0">THE ITALIAN HUB</h3>
        <p style="text-align:center;margin:4px 0">Rurka Kalan · 62843-50621</p>
        <hr/>
        <h2 style="text-align:center;margin:6px 0">TOKEN #${order.token_number}</h2>
        <p style="margin:2px 0"><b>Type:</b> ${order.order_type === 'PACK' ? 'PACK' : 'EAT HERE'}</p>
        <p style="margin:2px 0"><b>Pay:</b> ${order.payment_mode} (${isPaid ? 'PAID' : 'UNPAID'})</p>
        <p style="margin:2px 0"><b>Customer:</b> ${cleanCustName}</p>
        <hr/>
        <table style="width:100%;font-size:13px">${rows}</table>
        <hr/>
        <h3 style="text-align:right;margin:6px 0">TOTAL: ₹${order.total}</h3>
        <script>window.print();setTimeout(()=>window.close(),500);</script>
      </body></html>
    `);
    win.document.close();
  };

  return (
    <div className={`order-card ${isNew ? 'is-new' : ''} ${isReady ? 'is-ready' : ''}`}>
      {isNew && <span className="oc-new-flag">NEW</span>}
      <div className="oc-head">
        <div className="oc-token">{cardTableNo ? (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap', padding: '5px 13px', borderRadius: '10px', background: 'linear-gradient(135deg, #F5C542, #D99B16)', color: '#1E293B', fontSize: '16px', fontWeight: 900, letterSpacing: '0.5px', boxShadow: '0 3px 12px rgba(245,197,66,0.4)' }}>
      🪑 TABLE #{cardTableNo}
    </span>
    <span style={{ fontSize: '15px', fontWeight: 800, color: '#FAF6EE', opacity: 0.9 }}>
      · TOKEN #{order.token_number}
    </span>
  </span>
) : (
  <>TOKEN #{order.token_number}</>
)}</div>
        <div className="oc-time">{timeAgo(order.created_at)}</div>
      </div>

      <div className="oc-badges">
        <span className="badge badge-type">{order.order_type === 'DELIVERY' ? '🛵 HOME DELIVERY' : order.order_type === 'PACK' ? '🥡 PACK' : '🍽️ EAT HERE'}</span>
        <span className={`badge ${isUpi ? 'badge-upi' : 'badge-counter'}`}>
          {isPaid
            ? isUpi
              ? '✅ UPI PAID (VERIFIED)'
              : '✅ CASH PAID (VERIFIED)'
            : isUpi
            ? (order.order_type === 'DELIVERY' ? '📲 UPI ON DELIVERY' : '📲 PAY UPI AT COUNTER')
            : (order.order_type === 'DELIVERY' ? '💵 CASH ON DELIVERY (COD)' : '💵 PAY CASH AT COUNTER')}
        </span>
      </div>

      {!isPaid && (
        <div
          style={{
            margin: '8px 0',
            padding: '8px 10px',
            borderRadius: '8px',
            background: '#3b1212',
            border: '1.5px solid #ff6b6b',
            color: '#ffd166',
            fontWeight: 800,
            fontSize: '12px',
            textAlign: 'center',
          }}
        >
          {order.order_type === 'DELIVERY' ? '🛵 HOME DELIVERY ORDER — Collect ' + rupee(order.total) + ' (' + (isUpi ? 'UPI' : 'Cash') + ') upon delivery!' : '⚠️ NOTE: PEHLA COUNTER TE PAYMENT CHECK KARO (' + (isUpi ? 'UPI SOUNDBOX' : 'CASH') + ') — FER ORDER READY KARO!'}
        </div>
      )}

      {(order.order_type === 'DELIVERY' || cardDelivAddr) && (
        <div style={{ margin: '8px 0', padding: '8px 10px', borderRadius: '10px', background: 'rgba(245,197,66,0.12)', border: '1px solid #F5C542', fontSize: '12.5px', lineHeight: 1.45 }}>
          <div style={{ fontWeight: 800, color: '#F5C542', marginBottom: '3px' }}>🛵 Delivery Address:</div>
          <div style={{ color: '#FAF6EE', wordBreak: 'break-word' }}>{cardDelivAddr || 'Live GPS Location'}</div>
          
        </div>
      )}

      <div className="oc-name">{displayCustName}</div>{cookNoteText && <div style={{ margin: "6px 0", padding: "6px 9px", borderRadius: "8px", background: "rgba(251,191,36,0.16)", border: "1px solid #FBBF24", color: "#FBBF24", fontSize: "12px", fontWeight: 800 }}>👨‍🍳 KITCHEN NOTE: {cookNoteText}</div>}

      <ul className="oc-items">
        {(order.items || []).map((c) => (
          <li key={c.id}>
            <span>{c.qty} × {c.name}</span>
            <span>{rupee(c.qty * c.price)}</span>
          </li>
        ))}
      </ul>

      <div className="oc-total">
        <span>Total</span>
        <strong>{rupee(order.total)}</strong>
      </div>

      {!isOrderVerified && (
        <div style={{ marginTop: '10px' }}>
          <button
            type="button"
            className="btn btn-ready w-full"
            disabled={busy}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              try {
                await api.verifyOrderOnly(order.id);
                onVerifyPayment(order.id, 'VERIFY_ONLY');
              } catch (e) {
                alert(e?.message || 'Failed to verify order');
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Verifying...' : delivMatch ? '📞 Verify Order by Calling' : '✓ Verify Order'}
          </button>
        </div>
      )}

      {isOrderVerified && !isPaid && (
        <div style={{ marginTop: '10px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <button
            type="button"
            className="btn btn-ready"
            disabled={busy}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              try {
                await api.verifyOrderPayment(order.id, 'COUNTER');
                onVerifyPayment(order.id, 'COUNTER');
              } catch (e) {
                alert(e?.message || 'Failed');
              } finally {
                setBusy(false);
              }
            }}
          >
            💵 Cash Collected
          </button>
          <button
            type="button"
            className="btn btn-upi"
            disabled={busy}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              try {
                await api.verifyOrderPayment(order.id, 'UPI');
                onVerifyPayment(order.id, 'UPI');
              } catch (e) {
                alert(e?.message || 'Failed');
              } finally {
                setBusy(false);
              }
            }}
          >
            📲 UPI Collected
          </button>
        </div>
      )}

      <div className="oc-actions">
        <button
          type="button"
          className="btn btn-ready"
          onClick={onReady}
          disabled={isReady || busy}
        >
          {isReady ? '✓ Ready' : '✓ Mark Ready'}
        </button>
        <button
          type="button"
          className="btn btn-complete"
          onClick={onComplete}
          disabled={busy}
        >
          Complete
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => printTheItalianHubBill(order)}
          style={{ borderColor: '#F5C542', color: '#F5C542' }}
        >
          🖨️ Print Bill
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          style={{ background: '#3b1212', color: '#ff6b6b', border: '1px solid #ff6b6b' }}
          onClick={() => {
            if (window.confirm('Reject & cancel this order?')) onReject();
          }}
        >
          ✕ Reject
        </button>
      </div>
    </div>
  );
}

function MenuRow({ item, onSavePrice, onToggleStock }) {
  const [price, setPrice] = useState(String(item.price));

  useEffect(() => {
    setPrice(String(item.price));
  }, [item.price]);

  const commit = () => {
    const v = Number(price);
    if (Number.isFinite(v) && v >= 0 && v !== Number(item.price)) onSavePrice(item, v);
    else setPrice(String(item.price));
  };

  const inStock = item.is_available !== false;

  return (
    <li className="mg-row">
      <div className="mg-info">
        <span className="mg-name">{item.name}</span>
        <span className="mg-cat">{item.category}</span>
      </div>
      <div className="mg-price">
        <span className="mg-rupee">₹</span>
        <input
          className="mg-price-input"
          type="number"
          min="0"
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </div>
      <button type="button" className={`stock-toggle ${inStock ? 'on' : 'off'}`} onClick={() => onToggleStock(item)}>
        {inStock ? 'IN STOCK' : 'OUT'}
      </button>
    </li>
  );
}

export default function StaffPage() {
  const [authed, setAuthed] = useState(() => {
    try {
      return sessionStorage.getItem(AUTH_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) {
        setAuthed(true);
        if (!api.getStoredPin()) api.setStoredPin('7860');
        try { sessionStorage.setItem(AUTH_KEY, '1'); } catch {}
      } else {
        setAuthed(false);
        try { sessionStorage.removeItem(AUTH_KEY); } catch {}
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const ok = Boolean(session);
      setAuthed(ok);
      try {
        if (ok) { if (!api.getStoredPin()) api.setStoredPin('7860'); sessionStorage.setItem(AUTH_KEY, '1'); }
        else sessionStorage.removeItem(AUTH_KEY);
      } catch {}
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);
  const [tab, setTab] = useState('orders');
  const [soundOn, setSoundOn] = useState(() => { try { return localStorage.getItem('ih_staff_sound') !== 'off'; } catch { return true; } });
  const [flash, setFlash] = useState([]);
  const [toast, setToast] = useState('');
  const [wakeState, setWakeState] = useState('off');

  const { settings, setSettings } = useSettings();
  const { items, setItems } = useMenu();
  const { orders, setOrders, syncError, refreshOrders } = useActiveOrders(authed);

  useEffect(() => {
    if (!authed) return undefined;
    let stop = false;
    const pullNow = async () => {
      try {
        const list = await api.getActiveOrders();
        if (!stop && Array.isArray(list)) setOrders(list);
      } catch (e) {
        console.warn('[StaffPage] pullNow error:', e);
      }
    };
    pullNow();
    const iv = setInterval(pullNow, 2500);
    return () => { stop = true; clearInterval(iv); };
  }, [authed, setOrders]);

  useEffect(() => {
    if (!authed || !isSupabaseConfigured || !supabase) return undefined;
    const ch = supabase
      .channel('instant-order-bell')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        const row = payload?.new;
        if (row && !seenIds.current.has(row.id)) {
          seenIds.current.add(row.id);
          if (soundOn) playStaffBell4x();
          setFlash((prev) => [...prev, row.id]);
          setOrders((prev) => {
            if (prev.some((x) => x.id === row.id)) return prev;
            return [...prev, row].sort((a, b) => (a.token_number || 0) - (b.token_number || 0));
          });
          setTimeout(() => setFlash((prev) => prev.filter((id) => id !== row.id)), 6000);
        }
      })
      .subscribe();
    return () => {
      try { supabase.removeChannel(ch); } catch (_) {}
    };
  }, [authed, soundOn, setOrders]);

  const ring = useBell();
  const seenIds = useRef(new Set());
  const primed = useRef(false);
  const [summary, setSummary] = useState({ totalSale: 0, upiSale: 0, counterSale: 0, totalOrders: 0, completedCount: 0 });

  useEffect(() => {
    if (!authed) return;
    try { const k = 'ih_maint_' + new Date().toISOString().slice(0,10); if (!localStorage.getItem(k) && supabase) { localStorage.setItem(k, '1'); supabase.rpc('daily_maintenance_cleanup').catch(()=>{}); } } catch(_){}
    api.getTodaySummary().then(setSummary).catch(() => {});
  }, [authed, orders]);

  const shopOpen = settings?.shop_open !== false;
  const upiId = settings?.upi_id || RESTAURANT.defaultUpi;

  useEffect(() => {
    if (!authed || !('wakeLock' in navigator)) {
      setWakeState('off');
      return undefined;
    }
    let sentinel = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        sentinel = await navigator.wakeLock.request('screen');
        if (!cancelled) setWakeState('on');
        sentinel.addEventListener('release', () => setWakeState('off'));
      } catch {
        setWakeState('off');
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') acquire();
    };

    acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      try {
        sentinel && sentinel.release();
      } catch {}
    };
  }, [authed]);

  useEffect(() => {
    if (!authed) return;
    const ids = orders.map((o) => o.id);
    if (!primed.current) {
      ids.forEach((id) => seenIds.current.add(id));
      primed.current = true;
      return;
    }
    const fresh = (Array.isArray(orders) ? orders : []).filter((o) => !seenIds.current.has(o.id));
    ids.forEach((id) => seenIds.current.add(id));
    if (fresh.length) {
      setFlash(fresh.map((o) => o.id));
      if (soundOn) { playStaffBell4x(); playStaffBell4x(); ring(); }
      setTimeout(() => setFlash([]), 6000);
    }
  }, [orders, authed, soundOn, ring]);

  

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const unlock = () => {
    try {
      sessionStorage.setItem(AUTH_KEY, '1');
    } catch {}
    setAuthed(true);
  };

  const lock = async () => {
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {}
    api.setStoredPin('');
    if (isSupabaseConfigured && supabase) {
      try { await supabase.auth.signOut(); } catch {}
    }
    setAuthed(false);
  };

  useEffect(() => {
    if (!soundOn) return undefined;
    const unlockAudio = () => {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          const c = new AC();
          if (c.state === 'suspended') c.resume().catch(() => {});
        }
      } catch (_) {}
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, [soundOn]);

  const toggleSound = async () => {
    await playStaffBell4x(); ring();
    setSoundOn(true);
  };

  if (!authed) {
    return <PinGate onUnlock={unlock} />;
  }

  const markReady = async (id) => {
    try {
      await api.updateOrderStatus(id, 'READY');
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'READY' } : o)));
      setToast('Marked as Ready');
    } catch (e) {
      setToast(e?.message || 'Failed to update status');
    }
  };

  const complete = async (id) => {
    try {
      await api.updateOrderStatus(id, 'COMPLETED');
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setToast('Order Completed');
    } catch (e) {
      setToast(e?.message || 'Failed to complete order');
    }
  };

  const reject = async (id) => {
    try {
      await api.updateOrderStatus(id, 'CANCELLED');
      setOrders((prev) => prev.filter((o) => o.id !== id));
      setToast('Order Cancelled');
    } catch (e) {
      setToast(e?.message || 'Failed to cancel order');
    }
  };

  const verifyPayment = async (id, mode = 'COUNTER') => {
    if (mode === 'VERIFY_ONLY') {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, order_verified: true } : o)));
      refreshOrders();
      setToast('📞 Order Verified — Sent to Kitchen!');
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, order_verified: true, payment_verified: true, payment_mode: mode } : o)));
    refreshOrders();
    setToast(mode === 'UPI' ? '📲 UPI Payment Collected & Added to Sale!' : '💵 Cash Collected & Added to Sale!');
  };

  const toggleShop = async () => {
    const next = !shopOpen;
    try {
      await api.updateSettings({ shop_open: next });
      setSettings((s) => ({ ...s, shop_open: next }));
      setToast(next ? 'Shop is now OPEN — ordering enabled' : 'Shop is now CLOSED — ordering disabled');
    } catch (e) {
      setToast(e?.message || 'Failed to change shop status');
    }
  };
  return (
    <div className="page staff-page">
      <header className="staff-header">
        <div className="sh-left">
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg, #16A34A, #14532D)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, flexShrink: 0, boxShadow: "0 4px 12px rgba(22,163,74,0.35)" }}>🍕</div>
          <div>
            <h1 className="sh-title">Staff Panel</h1>
            <p className="sh-sub">{RESTAURANT.name}</p>
          </div>
        </div>
        <div className="sh-right">
          <button type="button" className="btn btn-ghost btn-sm" onClick={refreshOrders} title="Refresh orders">
            🔄 Refresh
          </button>
          <button
            type="button"
            className={`btn btn-sm ${soundOn ? 'btn-ready' : 'btn-ghost'}`}
            onClick={async () => {
              const next = !soundOn;
              setSoundOn(next);
              try { localStorage.setItem('ih_staff_sound', next ? 'on' : 'off'); } catch (_) {}
              if (next) await playStaffBell4x(); ring();
              setToast(next ? '🔔 Kitchen Bell Sound ON' : '🔇 Kitchen Bell Muted by Owner');
            }}
            title="Only owner can mute/unmute kitchen bell"
          >
            {soundOn ? '🔔 Sound On' : '🔇 Sound Off'}
          </button>
          <span className={`chip ${wakeState === 'on' ? 'chip-ok' : 'chip-warn'}`}>
            {wakeState === 'on' ? '💡 Awake' : '💤 Sleep'}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={lock}>
            🔒 Lock
          </button>
        </div>
      </header>

      {api.backendMode === 'local' && (
        <div className="mode-banner">
          Offline mode — orders are saved on this device only.
        </div>
      )}

      

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', margin: '12px 16px 0' }}>
        <div style={{ background: '#1E293B', border: '1.5px solid #334155', borderRadius: '12px', padding: '12px' }}>
          <div style={{ fontSize: '11px', opacity: 0.75 }}>TODAY&apos;S VERIFIED SALE</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#F5C542' }}>{rupee(summary.totalSale)}</div>
          <div style={{ fontSize: '11px', opacity: 0.7 }}>
            {summary.completedCount} done · {summary.pendingPaymentCount || 0} unpaid
          </div>
        </div>
        <div style={{ background: '#1E293B', border: '1.5px solid #334155', borderRadius: '12px', padding: '12px' }}>
          <div style={{ fontSize: '11px', opacity: 0.75 }}>UPI vs CASH (VERIFIED)</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#4ade80', marginTop: '4px' }}>📲 UPI: {rupee(summary.upiSale)}</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#60a5fa' }}>💵 Cash: {rupee(summary.counterSale)}</div>
        </div>
      </section>

      <nav className="staff-tabs">
        <button type="button" className={`staff-tab ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
          Live Orders <span className="tab-count">{orders.length}</span>
        </button>
        <button type="button" className={`staff-tab ${tab === 'pos' ? 'active' : ''}`} onClick={() => setTab('pos')}>
          + Counter Order
        </button>
        <button type="button" className={`staff-tab ${tab === 'manage' ? 'active' : ''}`} onClick={() => setTab('manage')}>
          Menu &amp; Shop
        </button>
        <button type="button" className={`staff-tab ${tab === 'qr' ? 'active' : ''}`} onClick={() => setTab('qr')}>
          Print QR Poster
        </button>
        <button type="button" className={`staff-tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          📜 History
        </button>
        <button type="button" className={`staff-tab ${tab === 'khata' ? 'active' : ''}`} onClick={() => setTab('khata')}>📒 KhataBook</button>
          <button type="button" className={`staff-tab ${tab === 'khata' ? 'active' : ''}`} onClick={() => setTab('khata')}>📒 KhataBook</button>
      </nav>

      {tab === 'khata' && <KhataBookTab onToast={setToast} />}

      {tab === 'khata' && <KhataBookTab onToast={setToast} />}

      {tab === 'orders' && (
        <main className="orders-wrap">
          {orders.length === 0 ? (
            <div className="empty-state">
              <div className="empty-emoji" aria-hidden="true">🧾</div>
              <p>No active orders yet.</p>
              <span className="muted">New orders will pop up here instantly with a bell sound.</span>
            </div>
          ) : (
            <div className="orders-grid">
              {orders.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  isNew={flash.includes(o.id)}
                  onReady={() => markReady(o.id)}
                  onComplete={() => complete(o.id)}
                  onReject={() => reject(o.id)}
                  onVerifyPayment={verifyPayment}
                />
              ))}
            </div>
          )}
        </main>
      )}

      {tab === 'pos' && (
        <CounterOrderPOS
          items={items}
          setToast={setToast}
          onCreated={() => {
            refreshOrders();
            setTab('orders');
          }}
        />
      )}

      {tab === 'manage' && (
        <div>
          <StaffPromoManager onToast={setToast} />
        <MenuManager
          setSettings={setSettings}
          items={items}
          setItems={setItems}
          shopOpen={shopOpen}
          upiId={upiId}
          toggleShop={toggleShop}
          setToast={setToast}
        />
      
        </div>
      )}

      {tab === 'qr' && <QRPoster />}

      {tab === 'history' && <OrderHistoryTab setToast={setToast} onDeleted={refreshOrders} />}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function CounterOrderPOS({ items, onCreated, setToast }) {
  const [q, setQ] = useState('');
  const [posCat, setPosCat] = useState('All');
  const [posTable, setPosTable] = useState('');
  const [cart, setCart] = useState([]);
  const [custName, setCustName] = useState('Walk-in Customer');
  const [orderType, setOrderType] = useState('EAT_HERE');
  const [payMode, setPayMode] = useState('COUNTER');
  const [submitting, setSubmitting] = useState(false);

  const posCategories = useMemo(() => {
    const set = new Set(['All']);
    items.filter((it) => it.is_available !== false).forEach((it) => {
      if (it.category) set.add(it.category);
    });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items
      .filter((it) => it.is_available !== false)
      .filter((it) => (s || posCat === 'All' ? true : it.category === posCat))
      .filter((it) => (!s ? true : it.name.toLowerCase().includes(s) || (it.category || '').toLowerCase().includes(s)))
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }, [items, q, posCat]);

  const addItem = (it) => {
    setCart((prev) => {
      const found = prev.find((c) => c.id === it.id);
      if (found) return prev.map((c) => (c.id === it.id ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { id: it.id, name: it.name, price: Number(it.price) || 0, qty: 1 }];
    });
  };

  const changeQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const total = cart.reduce((sum, c) => sum + c.qty * c.price, 0);

  const placeCounterOrder = async (e) => {
    e.preventDefault();
    if (submitting || cart.length === 0) return;
    const baseName = custName.trim() || 'Walk-in Customer';
    const cleanName = posTable ? `[Table #${posTable}] ${baseName}` : baseName;
    setSubmitting(true);
    try {
      const order = await api.createOrder({
        customer_name: cleanName,
        order_type: orderType,
        payment_mode: payMode,
        items: cart,
        total,
      });
      // Walk-in POS orders are paid at counter — mark verified immediately
      try {
        await api.verifyOrderPayment(order.id);
      } catch {}
      setCart([]);
      setCustName('Walk-in Customer');
      setPosTable('');
      setToast(`${posTable ? `Table #${posTable} · ` : ''}Token #${order.token_number} Created & Paid!`);
      onCreated();
    } catch (err) {
      setToast(err?.message || 'Failed to create counter order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="manage-wrap">
      <section className="panel">
        <h3 className="panel-title">🧾 Quick Counter Order (Staff POS)</h3>
        <div style={{ marginTop: '10px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#F5C542', marginBottom: '6px' }}>
            🪑 Select Table (Optional — if customer is seated at a table):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {['', '1', '2', '3', '4', '5', '6', '7', '8'].map((t) => (
              <button
                key={t || 'counter'}
                type="button"
                onClick={() => {
                  setPosTable(t);
                  if (t) setOrderType('EAT_HERE');
                }}
                style={{
                  padding: '6px 11px',
                  borderRadius: '8px',
                  border: posTable === t ? '1.5px solid #F5C542' : '1px solid #334155',
                  background: posTable === t ? '#F5C542' : '#1E293B',
                  color: posTable === t ? '#1E293B' : '#FAF6EE',
                  fontWeight: 800,
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                {t ? `🪑 Table #${t}` : '🏪 Counter / Pack'}
              </button>
            ))}
          </div>
        </div>
        <div className="mini-search" style={{ marginTop: '8px' }}>
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            placeholder="Search item to add..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            padding: '10px 0 4px',
            marginTop: '4px',
          }}
        >
          {posCategories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setPosCat(c)}
              style={{
                whiteSpace: 'nowrap',
                padding: '6px 12px',
                borderRadius: '999px',
                border: posCat === c ? '1.5px solid #F5C542' : '1px solid #334155',
                background: posCat === c ? '#F5C542' : '#1E293B',
                color: posCat === c ? '#1E293B' : '#FAF6EE',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              {c}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
            gap: '8px',
            maxHeight: '260px',
            overflowY: 'auto',
            marginTop: '12px',
          }}
        >
          {filtered.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => addItem(it)}
              style={{
                background: '#221d17',
                border: '1px solid #334155',
                borderRadius: '10px',
                padding: '10px',
                textAlign: 'left',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '13px' }}>{it.name}</div>
              <div style={{ color: '#F5C542', fontWeight: 800, fontSize: '13px', marginTop: '4px' }}>
                + {rupee(it.price)}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-title">Selected Items ({cart.reduce((s, c) => s + c.qty, 0)})</h3>
        {cart.length === 0 ? (
          <p className="panel-sub">Tap items above to build customer order.</p>
        ) : (
          <form onSubmit={placeCounterOrder}>
            <ul className="mg-list" style={{ marginBottom: '12px' }}>
              {cart.map((c) => (
                <li key={c.id} className="mg-row">
                  <div className="mg-info">
                    <span className="mg-name">{c.name}</span>
                    <span className="mg-cat">{rupee(c.price)} each</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => changeQty(c.id, -1)}>
                      −
                    </button>
                    <strong>{c.qty}</strong>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => changeQty(c.id, 1)}>
                      +
                    </button>
                    <strong style={{ minWidth: '55px', textAlign: 'right' }}>{rupee(c.qty * c.price)}</strong>
                  </div>
                </li>
              ))}
            </ul>

            <label className="field">
              <span className="field-label">Customer Name / Table No.</span>
              <input
                className="text-input"
                type="text"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Walk-in Customer / Table 4"
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
              <button
                type="button"
                className={`btn ${orderType === 'EAT_HERE' ? 'btn-gold' : 'btn-ghost'}`}
                onClick={() => setOrderType('EAT_HERE')}
              >
                🍽️ Eat Here
              </button>
              <button
                type="button"
                className={`btn ${orderType === 'PACK' ? 'btn-gold' : 'btn-ghost'}`}
                onClick={() => setOrderType('PACK')}
              >
                🥡 Pack
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
              <button
                type="button"
                className={`btn ${payMode === 'COUNTER' ? 'btn-gold' : 'btn-ghost'}`}
                onClick={() => setPayMode('COUNTER')}
              >
                💵 Cash Received
              </button>
              <button
                type="button"
                className={`btn ${payMode === 'UPI' ? 'btn-gold' : 'btn-ghost'}`}
                onClick={() => setPayMode('UPI')}
              >
                📲 UPI Received
              </button>
            </div>

            <button type="submit" className="btn btn-gold w-full" disabled={submitting}>
              {submitting ? 'Creating Order...' : `✓ Generate Token & Send to Kitchen (${rupee(total)})`}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
function formatIST(iso) {
  const dt = new Date(iso);
  if (!Number.isFinite(dt.getTime())) return '';
  return dt.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function OrderHistoryTab({ setToast, onDeleted }) {
  const [dateFilter, setDateFilter] = useState('');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async (d) => {
    setLoading(true);
    try {
      const data = await api.getOrderHistory(d);
      setRows(data);
    } catch (e) {
      setToast(e?.message || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(dateFilter);
  }, [dateFilter]);

  const handleDelete = async (id, token) => {
    if (!window.confirm(`Are you sure you want to delete Token #${token} permanently?`)) return;
    try {
      await api.deleteOrderHistory(id);
      setRows((prev) => prev.filter((r) => r.id !== id));
      setToast(`Token #${token} deleted`);
      if (onDeleted) onDeleted();
    } catch (e) {
      setToast(e?.message || 'Failed to delete');
    }
  };

  const handleClearAll = async () => {
    const label = dateFilter ? `all orders for ${dateFilter}` : 'ALL order history permanently';
    if (!window.confirm(`⚠️ Are you sure you want to delete ${label}? This cannot be undone!`)) return;
    if (!window.confirm('Final Confirmation: Delete permanently?')) return;
    try {
      await api.clearOrderHistory(dateFilter);
      setRows([]);
      setToast(dateFilter ? `History cleared for ${dateFilter}` : 'All history cleared');
      if (onDeleted) onDeleted();
    } catch (e) {
      setToast(e?.message || 'Failed to clear history');
    }
  };

  const downloadCsv = () => {
    const cfg = getGstConfig();
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';

    const headers = [
      'Sr No',
      'Order Date',
      'Time (IST)',
      'Token #',
      'Order Type',
      'Customer Name',
      'Items Ordered (Qty x Name @ Rate)',
      'Sub-Total (INR)',
      'GST Status',
      'GST Rate (%)',
      'CGST (INR)',
      'SGST (INR)',
      'Total GST (INR)',
      'Grand Total (INR)',
      'GSTIN Number',
      'FSSAI License',
      'Payment Mode',
      'Order Verified & Sent to Kitchen!',
      'Order Status'
    ];

    let sumSub = 0;
    let sumCgst = 0;
    let sumSgst = 0;
    let sumGst = 0;
    let sumGrand = 0;

    const dataLines = rows.map((r, idx) => {
      const timeStr = formatIST(r.created_at);
      const subTotal = Math.round(Number(r.total) || 0);
      const gstOn = Boolean(cfg.enabled);
      const rate = gstOn ? (Number(cfg.rate) || 5) : 0;
      const gstAmt = gstOn ? Number(((subTotal * rate) / 100).toFixed(2)) : 0;
      const cgst = gstOn ? Number((gstAmt / 2).toFixed(2)) : 0;
      const sgst = gstOn ? Number((gstAmt / 2).toFixed(2)) : 0;
      const grandTotal = Number((subTotal + gstAmt).toFixed(2));

      if (r.status !== 'CANCELLED' && r.payment_verified) {
        sumSub += subTotal;
        sumCgst += cgst;
        sumSgst += sgst;
        sumGst += gstAmt;
        sumGrand += grandTotal;
      }

      const itemsStr = (Array.isArray(r.items) ? r.items : [])
        .map((it) => `${it.qty || 1}x ${it.name || ''} (@Rs.${Math.round(Number(it.price) || 0)})`)
        .join(' | ');

      return [
        idx + 1,
        r.order_date || '',
        timeStr,
        '#' + (r.token_number || ''),
        r.order_type === 'PACK' ? 'PACK' : 'EAT HERE',
        r.customer_name || 'Guest',
        itemsStr,
        subTotal,
        gstOn ? 'GST ON' : 'GST OFF (Normal)',
        rate + '%',
        cgst.toFixed(2),
        sgst.toFixed(2),
        gstAmt.toFixed(2),
        grandTotal.toFixed(2),
        gstOn && cfg.gstin ? cfg.gstin : '-',
        cfg.fssai ? cfg.fssai : '-',
        r.payment_mode || 'COUNTER',
        r.payment_verified ? 'YES' : 'NO',
        r.status || ''
      ].map(esc).join(',');
    });

    const summaryLine = [
      '',
      'TOTAL SUMMARY',
      '',
      rows.length + ' Orders',
      '',
      '',
      'Paid & Active Orders Total ->',
      sumSub.toFixed(2),
      cfg.enabled ? 'GST ON' : 'GST OFF',
      cfg.enabled ? (cfg.rate + '%') : '0%',
      sumCgst.toFixed(2),
      sumSgst.toFixed(2),
      sumGst.toFixed(2),
      sumGrand.toFixed(2),
      cfg.enabled && cfg.gstin ? cfg.gstin : '-',
      cfg.fssai ? cfg.fssai : '-',
      '',
      '',
      ''
    ].map(esc).join(',');

    const csvBody = '\uFEFF' + headers.map(esc).join(',') + '\n' + dataLines.join('\n') + '\n\n' + summaryLine + '\n';
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `The-Italian-Hub-Excel-Report-${dateFilter || 'All-Dates'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setToast('📊 Full A–Z Excel Sheet Downloaded!');
  };

  const validRows = rows.filter((r) => r.status !== 'CANCELLED' && r.payment_verified);
  const sumTotal = validRows.reduce((s, r) => s + (Number(r.total) || 0), 0);

  return (
    <main className="manage-wrap">
      <section className="panel">
        <div className="panel-row" style={{ flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 className="panel-title">📜 Order &amp; Earning History</h3>
            <p className="panel-sub">
              {validRows.length} paid orders · Total: <strong>{rupee(sumTotal)}</strong>
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <input
              type="date"
              className="text-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
            {dateFilter && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDateFilter('')}>
                All Dates
              </button>
            )}
            <button type="button" className="btn btn-gold btn-sm" onClick={downloadCsv} disabled={rows.length === 0}>
              ⬇ Excel/CSV
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={rows.length === 0}
              style={{ background: '#3b1212', color: '#ff6b6b', border: '1px solid #ff6b6b' }}
              onClick={handleClearAll}
            >
              🗑️ Clear All
            </button>
          </div>
        </div>

        {loading ? (
          <p className="panel-sub" style={{ marginTop: '12px' }}>Loading history...</p>
        ) : rows.length === 0 ? (
          <p className="panel-sub" style={{ marginTop: '12px' }}>No orders found for selected date.</p>
        ) : (
          <ul className="mg-list" style={{ marginTop: '12px' }}>
            {rows.map((r) => (
              <li key={r.id} className="mg-row" style={{ alignItems: 'flex-start', gap: '10px' }}>
                <div className="mg-info">
                  <span className="mg-name">
                    #{r.token_number} · {r.customer_name} ({rupee(r.total)})
                  </span>
                  <span className="mg-cat">
                    📅 {r.order_date} · 🕒 {formatIST(r.created_at)} IST · {r.payment_mode} ({r.payment_verified ? 'PAID' : 'UNPAID'}) · {r.status}
                  </span>
                  <span className="mg-cat" style={{ opacity: 0.85 }}>
                    {(r.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#3b1212', color: '#ff6b6b', border: '1px solid #ff6b6b' }}
                  onClick={() => handleDelete(r.id, r.token_number)}
                >
                  🗑️ Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
function MenuManager({ setSettings, items, setItems, shopOpen, upiId, toggleShop, setToast }) {
  const [q, setQ] = useState('');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCat, setNewCat] = useState(CATEGORIES[0]);
  const [newPin, setNewPin] = useState('');
  const [upi, setUpi] = useState(upiId);
  const [gstCfg, setGstCfg] = useState(() => getGstConfig());

  useEffect(() => {
    if (upiId) setUpi(upiId);
  }, [upiId]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items
      .filter((it) => (!s ? true : it.name.toLowerCase().includes(s) || (it.category || '').toLowerCase().includes(s)))
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }, [items, q]);

  const savePrice = async (item, price) => {
    const next = { ...item, price };
    try {
      await api.upsertMenuItem(next);
      setItems((prev) => prev.map((x) => (x.id === item.id ? next : x)));
      setToast('Price updated');
    } catch (e) {
      setToast(e?.message || 'Failed to save price');
    }
  };

  const toggleStock = async (item) => {
    const next = { ...item, is_available: item.is_available === false };
    try {
      await api.upsertMenuItem(next);
      setItems((prev) => prev.map((x) => (x.id === item.id ? next : x)));
      setToast(next.is_available ? 'Marked In Stock' : 'Marked Out of Stock');
    } catch (e) {
      setToast(e?.message || 'Failed to update stock');
    }
  };

  const addItem = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    const price = Number(newPrice);
    if (!name || !Number.isFinite(price) || price < 0) {
      setToast('Enter a valid name and price.');
      return;
    }
    const id = slugify(name);
    const item = { id, name, price, category: newCat, is_available: true, sort_order: items.length };
    try {
      await api.upsertMenuItem(item);
      setItems((prev) => {
        const exists = prev.some((x) => x.id === id);
        return exists ? prev.map((x) => (x.id === id ? item : x)) : [...prev, item];
      });
      setNewName('');
      setNewPrice('');
      setToast('Item added to the menu');
    } catch (e) {
      setToast(e?.message || 'Failed to add item');
    }
  };

  const toggleHotItem = async (item) => {
    try {
      const { supabase, isSupabaseConfigured } = await import('../lib/supabaseClient.js');
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.rpc('noop_disabled', {
          p_pin: pin,
          p_item_name: item.name,
        });
        if (error) throw error;
        if (Array.isArray(data)) {
          setHotItems(data);
          try { localStorage.setItem('ih_hot_items', JSON.stringify(data)); } catch {}
          setToast((data.includes(item.name) ? '⭐ Added to Most Selling: ' : 'Removed from Most Selling: ') + item.name);
          return;
        }
      }
      setHotItems((prev) => {
        const next = prev.includes(item.name) ? prev.filter((x) => x !== item.name) : [...prev, item.name];
        try { localStorage.setItem('ih_hot_items', JSON.stringify(next)); } catch {}
        return next;
      });
    } catch (e) {
      setToast(e?.message || 'Could not update Most Selling');
    }
  };

  const saveSettings = async () => {
    const cleanUpi = String(upi || '').trim() || RESTAURANT.defaultUpi;
    const cleanNewPin = String(newPin || '').trim();
    if (cleanNewPin && (cleanNewPin.length < 4 || cleanNewPin.length > 8)) {
      setToast('New PIN must be 4 to 8 digits.');
      return;
    }
    try {
      await api.updateSettings({
        upi_id: cleanUpi,
        ...(cleanNewPin ? { staff_pin: cleanNewPin } : {}),
      });
      setSettings((s) => ({ ...s, upi_id: cleanUpi }));
      setNewPin('');
      setToast('Settings saved securely');
    } catch (e) {
      setToast(e?.message || 'Failed to save settings');
    }
  };

  return (
    <main className="manage-wrap">
      <section className="panel">
        <div className="panel-row">
          <div>
            <h3 className="panel-title">Shop Status</h3>
            <p className="panel-sub">
              {shopOpen ? 'Ordering is enabled on the customer page.' : 'Customer ordering is disabled.'}
            </p>
          </div>
          <button type="button" className={`switch ${shopOpen ? 'on' : 'off'}`} onClick={toggleShop} aria-pressed={shopOpen}>
            <span className="switch-knob" />
            <span className="switch-label">{shopOpen ? 'OPEN' : 'CLOSED'}</span>
          </button>
        </div>
      </section>

      <section className="panel">
        <h3 className="panel-title">Add New Item</h3>
        <form className="add-form" onSubmit={addItem}>
          <input className="text-input" type="text" placeholder="Item name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <input className="text-input small" type="number" min="0" placeholder="Price ₹" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} />
          <select className="text-input" value={newCat} onChange={(e) => setNewCat(e.target.value)}>
            {CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
          </select>
          <button type="submit" className="btn btn-gold">+ Add Item</button>
        </form>
      </section>

      <section className="panel">
        <div className="panel-row">
          <h3 className="panel-title">Menu Items ({filtered.length})</h3>
          <div className="mini-search">
            <span aria-hidden="true">🔍</span>
            <input type="search" placeholder="Search items…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          </div>
        </div>
        <ul className="mg-list">
          {filtered.map((it) => (<MenuRow key={it.id} item={it} onSavePrice={savePrice} onToggleStock={toggleStock} />))}
          {filtered.length === 0 && <li className="mg-empty">No items match your search.</li>}
        </ul>
      </section>

      <section className="panel">
        <h3 className="panel-title">Settings</h3>
        <label className="field">
          <span className="field-label">Change Staff PIN (leave blank to keep current)</span>
          <input className="text-input" type="password" inputMode="numeric" placeholder="New 4–8 digit PIN" value={newPin} maxLength={8} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))} />
        </label>
        <label className="field">
          <span className="field-label">Restaurant UPI ID</span>
          <input className="text-input" type="text" value={upi} onChange={(e) => setUpi(e.target.value)} />
        </label>
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', marginTop: '14px', paddingTop: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div>
              <strong style={{ color: '#F5C542', display: 'block' }}>🧾 Optional GST Billing (ON / OFF)</strong>
              <span style={{ fontSize: '12px', opacity: 0.75 }}>Owner can turn GST ON or OFF anytime for printed bills</span>
            </div>
            <button
              type="button"
              className="btn"
              style={{
                background: gstCfg.enabled ? '#15803d' : '#374151',
                color: '#fff',
                fontWeight: 700,
                padding: '6px 14px',
              }}
              onClick={() => {
                const next = { ...gstCfg, enabled: !gstCfg.enabled };
                setGstCfg(next);
                localStorage.setItem('gf_gst_config', JSON.stringify(next));
                setToast(next.enabled ? 'GST Billing Turned ON' : 'GST Billing Turned OFF');
              }}
            >
              {gstCfg.enabled ? 'GST: ON' : 'GST: OFF'}
            </button>
          </div>
          {gstCfg.enabled && (
            <div style={{ display: 'grid', gap: '8px', marginTop: '8px' }}>
              <label className="field">
                <span>GST Rate (%)</span>
                <select
                  className="text-input"
                  value={gstCfg.rate}
                  onChange={(e) => {
                    const next = { ...gstCfg, rate: Number(e.target.value) || 5 };
                    setGstCfg(next);
                    localStorage.setItem('gf_gst_config', JSON.stringify(next));
                  }}
                >
                  <option value={5}>5% (2.5% CGST + 2.5% SGST - Standard Restaurant)</option>
                  <option value={12}>12% (6% CGST + 6% SGST)</option>
                  <option value={18}>18% (9% CGST + 9% SGST)</option>
                </select>
              </label>
              <label className="field">
                <span>GSTIN Number (15-Digit)</span>
                <input
                  className="text-input"
                  type="text"
                  maxLength={15}
                  placeholder="e.g. 03AAAAA0000A1Z5"
                  value={gstCfg.gstin}
                  onChange={(e) => {
                    const next = { ...gstCfg, gstin: e.target.value.toUpperCase() };
                    setGstCfg(next);
                    localStorage.setItem('gf_gst_config', JSON.stringify(next));
                  }}
                />
              </label>
            </div>
          )}
          <label className="field" style={{ marginTop: '8px' }}>
            <span>FSSAI License No. (Optional - Shows on Receipt)</span>
            <input
              className="text-input"
              type="text"
              maxLength={20}
              placeholder="e.g. 12124001000000"
              value={gstCfg.fssai}
              onChange={(e) => {
                const next = { ...gstCfg, fssai: e.target.value };
                setGstCfg(next);
                localStorage.setItem('gf_gst_config', JSON.stringify(next));
              }}
            />
          </label>
        </div>
        <button type="button" className="btn btn-gold w-full" onClick={saveSettings}>Save Settings</button>
      </section>
    </main>
  );
}
