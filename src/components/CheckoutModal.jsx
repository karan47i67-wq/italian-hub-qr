import React, { useEffect, useState } from 'react';
import { LIMITS, RESTAURANT, rupee } from '../lib/format.js';

const NAME_KEY = 'gf_name';
const PHONE_KEY = 'gf_phone';
const ADDRESS_KEY = 'gf_address';
const GPS_KEY = 'gf_gps';

function isValidCustomerDetails(rawName, rawPhone, orderType = 'EAT_HERE') {
  const trimmed = String(rawName || '').trim();
  const cleanPhone = String(rawPhone || '').replace(/\D/g, '');

  if (!trimmed || trimmed.length < 2 || !/[a-zA-Z\u0A00-\u0A7F]{2,}/.test(trimmed)) {
    return 'Please enter your real name (at least 2 letters).';
  }
  const lowerName = trimmed.toLowerCase();
  const fakeNames = new Set(['test', 'testing', 'fake', 'dummy', 'asdf', 'qwerty', 'xyz', 'abc', 'user', 'guest', 'none', 'null', 'admin']);
  if (fakeNames.has(lowerName) || /^(.)\1{2,}$/.test(lowerName)) {
    return 'Please enter your real name to place an order.';
  }

  if (orderType !== 'DELIVERY' && cleanPhone.length === 0) return '';
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
  }
  // Block repeated digits (e.g. 9999999999 or 9888888888)
  if (/^(\d)\1{9}$/.test(cleanPhone) || /(\d)\1{5,}/.test(cleanPhone)) {
    return 'Invalid mobile number (repeated digits not allowed).';
  }
  // Block alternating pairs (e.g. 6767676767, 9898989898)
  if (/^(\d\d)\1{4}$/.test(cleanPhone)) {
    return 'Invalid mobile number pattern. Please enter your real number.';
  }
  // Block sequential numbers (e.g. 9876543210, 6789012345, 7654321098)
  const seqAsc = '01234567890123456789';
  const seqDesc = '98765432109876543210';
  if (seqAsc.includes(cleanPhone) || seqDesc.includes(cleanPhone)) {
    return 'Sequential fake numbers are not allowed. Enter your real mobile number.';
  }
  const fakeNums = new Set(['9988776655', '9988776644', '9123456789', '9876501234', '9000000000', '8000000000', '7000000000', '6000000000']);
  if (fakeNums.has(cleanPhone)) {
    return 'Please enter your real mobile number.';
  }
  return '';
}

export default function CheckoutModal({ open, onClose, cart, total, count, onSubmit, serverError, tableNo, deliveryMode = false }) {
  const [phone, setPhone] = useState(() => {
    try {
      return localStorage.getItem(PHONE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem(NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [orderType, setOrderType] = useState(deliveryMode ? 'DELIVERY' : 'EAT_HERE');
  React.useEffect(() => { setOrderType(deliveryMode ? 'DELIVERY' : 'EAT_HERE'); }, [deliveryMode, open]);
  const [cookNotes, setCookNotes] = useState([]);
  const toggleCookNote = (n) => setCookNotes((prev) => prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]);
  const [address, setAddress] = useState(() => { try { return localStorage.getItem(ADDRESS_KEY) || ''; } catch { return ''; } });
  const [gpsUrl, setGpsUrl] = useState(() => {
    try {
      const raw = localStorage.getItem(GPS_KEY) || '';
      const m = raw.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
      return m ? 'https://https://google.com/maps/search/?api=1&query=' + m[1] + ',' + m[2] : '';
    } catch { return ''; }
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [isEditingAddr, setIsEditingAddr] = useState(() => { try { return !localStorage.getItem(ADDRESS_KEY) && !localStorage.getItem(GPS_KEY); } catch { return true; } });
  const [submitting, setSubmitting] = useState(null);
  const [confirmMode, setConfirmMode] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSubmitting(null);
      setConfirmMode(null);
      setError('');
      try {
        const savedN = localStorage.getItem(NAME_KEY);
        const savedP = localStorage.getItem(PHONE_KEY);
        if (savedN && !name) setName(savedN);
        if (savedP && !phone) setPhone(savedP);
      } catch {}
    }
  }, [open]);

  useEffect(() => {
    try {
      localStorage.setItem(NAME_KEY, name);
      localStorage.setItem(PHONE_KEY, phone);
      localStorage.setItem(ADDRESS_KEY, address);
      localStorage.setItem(GPS_KEY, gpsUrl);
    } catch {}
  }, [name, phone]);

  useEffect(() => {
    if (serverError) setError(serverError);
  }, [serverError]);

  if (!open) return null;

  const fetchLiveLocation = () => {
    if (gpsLoading) return;
    if (!('geolocation' in navigator)) { setError('GPS not supported on this browser.'); return; }
    setGpsLoading(true); setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setGpsUrl(['https://', 'https://google.com', '/?q=', lat, ',', lng].join(''));
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        setError(err.code === 1 ? 'Location permission denied. Type address below.' : 'Could not fetch GPS. Type address below.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const overLimit = count > LIMITS.maxItems || total > LIMITS.maxTotal;

  const askFinalConfirm = (mode) => {
    if (submitting) return;
    const lastTs = Number(localStorage.getItem('ih_last_order_ts') || 0);
    if (Date.now() - lastTs < 45000) {
      const waitS = Math.ceil((45000 - (Date.now() - lastTs)) / 1000);
      setError(`Please wait ${waitS}s before placing another order.`);
      return;
    }
    const validationErr = isValidCustomerDetails(name, phone, orderType);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    if (orderType === 'DELIVERY' && total < 150) {
      setError(`Minimum order for Home Delivery is ₹150. Please add ${rupee(150 - total)} more or select Eat Here / Pack.`);
      return;
    }
    if (orderType === 'DELIVERY' && address.trim().length < 6) { setError('Please enter your complete delivery address (House No, Street, Village/Area).'); return; }
    if (overLimit) {
      setError(
        `Order limit is ${LIMITS.maxItems} items or ${rupee(LIMITS.maxTotal)}. For bulk/party orders, visit counter or call ${RESTAURANT.phoneDisplay}.`
      );
      return;
    }
    setError('');
    setConfirmMode(mode);
  };

  const submit = async (mode) => {
    if (submitting) return;
    const lastTs = Number(localStorage.getItem('ih_last_order_ts') || 0);
    if (Date.now() - lastTs < 45000) {
      const waitS = Math.ceil((45000 - (Date.now() - lastTs)) / 1000);
      setError(`Please wait ${waitS}s before placing another order.`);
      return;
    }
    const validationErr = isValidCustomerDetails(name, phone, orderType);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    const trimmed = name.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    if (orderType === 'DELIVERY' && total < 150) {
      setError(`Minimum order for Home Delivery is ₹150. Please add ${rupee(150 - total)} more or select Eat Here / Pack.`);
      return;
    }
    if (orderType === 'DELIVERY' && address.trim().length < 6) { setError('Please enter your complete delivery address (House No, Street, Village/Area).'); return; }
    if (overLimit) {
      setError(
        `Order limit is ${LIMITS.maxItems} items or ${rupee(LIMITS.maxTotal)}. For bulk/party orders, visit counter or call ${RESTAURANT.phoneDisplay}.`
      );
      return;
    }
    setError('');
    try { localStorage.setItem(NAME_KEY, trimmed); localStorage.setItem(PHONE_KEY, cleanPhone); localStorage.setItem(ADDRESS_KEY, address.trim()); localStorage.setItem(GPS_KEY, gpsUrl); setIsEditingAddr(false); } catch {}
    setSubmitting(mode);
    try {
      const ok = await onSubmit({
        customer_name: (orderType === 'DELIVERY' ? '[DELIVERY: ' + address.trim() + '] ' : (tableNo ? '[Table #' + tableNo + '] ' : '')) + trimmed + ' (' + cleanPhone + ')' + (cookNotes.length ? ' [NOTE: ' + cookNotes.join(', ') + ']' : ''),
        order_type: (mode === 'DELIVERY' || orderType === 'DELIVERY') ? 'DELIVERY' : orderType,
        payment_mode: mode,
      });
      if (!ok) setSubmitting(null);
    } catch (e) {
      console.error(e);
      setSubmitting(null);
      setError(e?.message || 'Could not place order. Please try again or call ' + RESTAURANT.phoneDisplay + '.');
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm your order"
      onClick={() => !submitting && onClose()}
    >
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />

        <div className="sheet-head">
          <h2>Confirm Order {tableNo && <span style={{ marginLeft: '8px', padding: '3px 10px', borderRadius: '999px', background: '#F5C542', color: '#F1F5F9', fontSize: '13px', fontWeight: 900, verticalAlign: 'middle' }}>🪑 TABLE #{tableNo}</span>}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close" disabled={!!submitting}>
            ✕
          </button>
        </div>

        <div className="sheet-body">
          <label className="field">
            <span className="field-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span>Your Name *</span>{name && phone.length === 10 && <span style={{ fontSize: "11px", color: "#4ADE80", fontWeight: 700 }}>✓ Auto-saved for next order</span>}</span>
            <input
              className="text-input"
              type="text"
              inputMode="text"
              autoComplete="name"
              placeholder="e.g. Harpreet"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              disabled={!!submitting}
            />
          </label>

          <label className="field">
            <span className="field-label">Mobile Number (10 Digits) *</span>
            <input
              className="text-input"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 98140XXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              disabled={!!submitting}
            />
          </label>

          <div className="field">
            <span className="field-label">Order Type</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
              {(deliveryMode ? [{ id: 'DELIVERY', label: '🛵 Home Delivery' }] : [{ id: 'EAT_HERE', label: '🍽️ Eat Here' }, { id: 'PACK', label: '🥡 Pack' }]).map((opt) => (
                <button key={opt.id} type="button" onClick={() => { setOrderType(opt.id); setError(''); }} disabled={!!submitting}
                  style={{ padding: '11px 6px', borderRadius: '12px', border: orderType === opt.id ? '2px solid #15803D' : '1.5px solid #CBD5E1', background: orderType === opt.id ? '#16A34A' : '#F8FAFC', color: orderType === opt.id ? '#FFFFFF' : '#0F172A', fontWeight: 800, fontSize: '12.5px', cursor: 'pointer', boxShadow: orderType === opt.id ? '0 4px 10px rgba(22,163,74,0.25)' : '0 1px 2px rgba(0,0,0,0.05)' }}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          {orderType === 'DELIVERY' && (
            <div style={{ padding: '10px', borderRadius: '10px', background: 'rgba(245,197,66,0.08)', border: '1px solid rgba(245,197,66,0.35)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#F5C542' }}>🛵 Home Delivery Address (Min ₹150 Rurka Kalan / ₹250 Outside) *</span>
                {!isEditingAddr && address.trim() && (
                  <button
                    type="button"
                    onClick={() => setIsEditingAddr(true)}
                    disabled={!!submitting}
                    style={{ padding: '4px 10px', borderRadius: '8px', border: '1px solid #F5C542', background: 'rgba(245,197,66,0.16)', color: '#F5C542', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    ✏️ Edit Address
                  </button>
                )}
              </div>

              {!isEditingAddr && address.trim() ? (
                <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(74,222,128,0.35)', fontSize: '12.5px', color: '#0F172A', lineHeight: 1.45 }}>
                  <div style={{ fontSize: '11px', color: '#4ADE80', fontWeight: 800, marginBottom: '2px' }}>✓ Saved Delivery Address</div>
                  <div>{address.trim()}</div>
                </div>
              ) : (
                <>
                  <textarea
                    className="text-input"
                    rows={2}
                    placeholder="House No, Street, Village / Mohalla, Landmark..."
                    value={address}
                    maxLength={180}
                    onChange={(e) => setAddress(e.target.value)}
                    disabled={!!submitting}
                    style={{ resize: 'none', fontSize: '13px', padding: '8px 10px' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                    <span style={{ opacity: 0.7 }}>Free Delivery in Rurka Kalan (Min ₹150) · Outside Min ₹250 (+₹10/km)</span>
                    {address.trim().length >= 6 && (
                      <button type="button" onClick={() => setIsEditingAddr(false)} style={{ background: 'none', border: 'none', color: '#F5C542', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}>✓ Save Address</button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
          <div className="field">
            <span className="field-label">Cooking Preferences (Optional)</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {['🌶️ Less Spicy', '🧈 Extra Butter', '🧀 Extra Cheese'].map((note) => {
                const active = cookNotes.includes(note);
                return (
                  <button
                    key={note}
                    type="button"
                    onClick={() => toggleCookNote(note)}
                    disabled={!!submitting}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '999px',
                      border: active ? '1.5px solid #16A34A' : '1px solid rgba(31,41,55,0.18)',
                      background: active ? 'rgba(22,163,74,0.14)' : 'transparent',
                      color: active ? '#15803D' : 'inherit',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? '✓ ' : '+ '}{note}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="order-summary">
            <div className="summary-head">
              <span>
                {count} item{count !== 1 ? 's' : ''}
              </span>
              <span className="summary-total">{rupee(total)}</span>
            </div>
            <ul className="summary-list">
              {cart.map((c) => (
                <li key={c.id}>
                  <span className="sum-name">
                    {c.qty} × {c.name}
                  </span>
                  <span className="sum-price">{rupee(c.qty * c.price)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: orderType === 'DELIVERY' ? '#ECFDF5' : '#FEFCE8',
              border: orderType === 'DELIVERY' ? '1.5px solid #16A34A' : '1.5px solid #EAB308',
              color: orderType === 'DELIVERY' ? '#15803D' : '#854D0E',
              fontSize: '12.5px',
              textAlign: 'center',
              fontWeight: 700,
            }}
          >
            {orderType === 'DELIVERY'
              ? '🛵 Pay Cash on Delivery (COD) or UPI to our delivery rider at your doorstep.'
              : 'ℹ️ Both Cash & UPI payments are accepted at the counter only.'}
          </div>

          {overLimit && (
            <p className="limit-note">
              Max {LIMITS.maxItems} items or {rupee(LIMITS.maxTotal)} per order. For bulk/party orders, please visit counter
              or call {RESTAURANT.phoneDisplay}.
            </p>
          )}

          {error && <p className="error-note">{error}</p>}
        </div>

        <div className="sheet-foot">
          <button
            type="button"
            className="btn btn-counter"
            onClick={() => askFinalConfirm('COUNTER')}
            disabled={!!submitting || overLimit}
          >
            {submitting === 'COUNTER' ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <>
                {orderType === 'DELIVERY' ? '💵 Cash on Delivery (COD)' : '💵 Pay Cash at Counter'} <span className="btn-sub">{rupee(total)}</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-upi"
            onClick={() => askFinalConfirm('UPI')}
            disabled={!!submitting || overLimit}
          >
            {submitting === 'UPI' ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <>
                {orderType === 'DELIVERY' ? '📲 UPI on Delivery' : '📲 Pay UPI at Counter'} <span className="btn-sub">({orderType === 'DELIVERY' ? 'Pay Rider via UPI' : 'Scan QR at Counter'} · {rupee(total)})</span>
              </>
            )}
          </button>
        </div>
      </div>
        {confirmMode && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
              zIndex: 9999,
            }}
            onClick={() => !submitting && setConfirmMode(null)}
          >
            <div
              style={{
                background: '#1C160E',
                border: '1.5px solid #F5C542',
                borderRadius: '14px',
                padding: '18px',
                width: '100%',
                maxWidth: '360px',
                color: '#0F172A',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 style={{ margin: '0 0 8px', color: '#15803D', fontSize: '18px' }}>Confirm Your Order?</h3>
              <p style={{ margin: '0 0 12px', fontSize: '13px', opacity: 0.85 }}>
                Please verify your details before sending to kitchen:
              </p>
              <div style={{ background: '#F1F5F9', borderRadius: '10px', padding: '10px 12px', fontSize: '13px', lineHeight: 1.6, marginBottom: '14px' }}>
                <div><strong>Name:</strong> {name.trim()}</div>
                <div><strong>Mobile:</strong> {phone}</div>
                <div><strong>Type:</strong> {orderType === 'DELIVERY' ? '🛵 Home Delivery' : orderType === 'PACK' ? '🥡 Pack (Takeaway)' : `🍽️ Eat Here${tableNo ? ` (Table #${tableNo})` : ''}`}</div>{orderType === 'DELIVERY' && <div><strong>Address:</strong> {address.trim()}</div>}
                <div><strong>Payment:</strong> {confirmMode === 'UPI' ? (orderType === 'DELIVERY' ? '📲 UPI on Delivery' : '📲 UPI at Counter') : (orderType === 'DELIVERY' ? '💵 Cash on Delivery (COD)' : '💵 Cash at Counter')}</div>
                <div style={{ color: '#15803D', fontSize: '15px', marginTop: '4px' }}>
                  <strong>Total Payable: {rupee(total)}</strong>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  disabled={!!submitting}
                  onClick={() => setConfirmMode(null)}
                >
                  ✕ Edit
                </button>
                <button
                  type="button"
                  className="btn btn-gold"
                  style={{ flex: 2, fontWeight: 800 }}
                  disabled={!!submitting}
                  onClick={() => submit(confirmMode)}
                >
                  {submitting ? 'Placing...' : '✓ Yes, Confirm Order'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
  );
}
