import { playOrderDoneSound } from '../lib/sounds.js';
import React, { useEffect, useRef, useState } from 'react';
import Confetti from './Confetti.jsx';
import * as api from '../lib/api.js';
import { RESTAURANT, rupee } from '../lib/format.js';

const getSteps = (isDeliv) => [
  { key: 'SENT', label: isDeliv ? 'Verify Order' : 'Pay at Counter', icon: isDeliv ? '✅' : '💵' },
  { key: 'KITCHEN', label: 'Preparing in Kitchen', icon: '🍳' },
  { key: 'READY', label: isDeliv ? 'Out for Delivery!' : 'Ready to Serve!', icon: isDeliv ? '🛵' : '🔔' },
];

function playCustomerReadyBell() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    [660, 880, 1100].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = now + i * 0.16;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.4, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
    if ('vibrate' in navigator) navigator.vibrate([300, 150, 300, 150, 400]);
  } catch (_) {}
}

export default function Confirmation({ order, upiId, onNewOrder }) {
  const [liveOrder, setLiveOrder] = useState(order);
  const [copied, setCopied] = useState(false);
  const [notifPerm, setNotifPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  const alertedReadyRef = useRef(false);

  const requestNotif = async () => {
    if (!('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
      playCustomerReadyBell();
    } catch (_) {}
  };

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then(setNotifPerm).catch(() => {});
    }
  }, []);

  useEffect(() => {
    setLiveOrder(order);
    if (order && String(order.status || "").toUpperCase() !== "CANCELLED") playOrderDoneSound();
  }, [order?.id]);

  useEffect(() => {
    let stopped = false;
    const tick = async () => {
      try {
        const fresh = await api.getOrder(order.id);
        if (!stopped && fresh) {
          setLiveOrder(fresh);
          if (String(fresh.status).toUpperCase() === 'READY' && !alertedReadyRef.current) {
            alertedReadyRef.current = true;
            playCustomerReadyBell();
            if ('Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification('🎉 Order Ready — The Italian Hub', {
                  body: `Token #${fresh.token_number || ''} is READY! Please collect from counter / rider on the way.`,
                  icon: '/icon-512.png',
                });
              } catch (_) {}
            }
          }
        }
      } catch {}
    };
    tick();
    const iv = setInterval(tick, 3000);
    return () => {
      stopped = true;
      clearInterval(iv);
    };
  }, [order.id]);

  const currentStatus = (liveOrder?.status || 'PREPARING').toUpperCase();
  const isCancelled = currentStatus === 'CANCELLED';
  const isPaid = liveOrder?.payment_verified === true;
  const isOrderVerified = liveOrder?.order_verified === true || isPaid;
  const [secsLeft, setSecsLeft] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [cancelledBySelf, setCancelledBySelf] = useState(false);
  const [cancelErr, setCancelErr] = useState('');

  useEffect(() => {
    const calc = () => {
      const createdMs = liveOrder?.created_at ? new Date(liveOrder.created_at).getTime() : Date.now();
      const elapsed = Math.floor((Date.now() - createdMs) / 1000);
      setSecsLeft(Math.max(0, 120 - elapsed));
    };
    calc();
    const t = setInterval(calc, 1000);
    return () => clearInterval(t);
  }, [liveOrder?.created_at]);

  const handleCustomerCancel = async () => {
    if (cancelling || secsLeft <= 0) return;
    if (!window.confirm('Cancel this order? You can only cancel within 2 minutes of ordering.')) return;
    setCancelling(true);
    setCancelErr('');
    try {
      await api.cancelOrderByCustomer(liveOrder.id, liveOrder);
      setCancelledBySelf(true);
      setLiveOrder((prev) => ({ ...prev, status: 'CANCELLED' }));
    } catch (e) {
      setCancelErr(e?.message || 'Could not cancel order.');
    } finally {
      setCancelling(false);
    }
  };
  const isUpi = String(liveOrder?.payment_mode || '').toUpperCase() === 'UPI';
  const rawCheck = String(liveOrder?.customer_name || '');
  const isDelivery = String(liveOrder?.order_type || '').toUpperCase() === 'DELIVERY' || /^\[DELIVERY:/i.test(rawCheck);
  const isPack = String(liveOrder?.order_type || '').toUpperCase() === 'PACK';
  const rawC = String(liveOrder?.customer_name || 'Guest');
  const dm = rawC.match(/^\[DELIVERY:\s*([^\]]+)\]\s*/i);
  const tm = rawC.match(/^\[Table #([^\]]+)\]\s*/i);
  const parsedAddr = dm ? dm[1].split('| GPS:')[0].trim() : '';
  const cleanName = dm ? rawC.slice(dm[0].length) : tm ? 'Table #' + tm[1] + ' — ' + rawC.slice(tm[0].length) : rawC;

  let stepIndex = 0;
  if (currentStatus === 'READY' || currentStatus === 'COMPLETED') {
    stepIndex = 2;
  } else if (isOrderVerified) {
    stepIndex = 1;
  }

  const progress = (stepIndex / (getSteps(isDelivery).length - 1)) * 100;
  const activeUpiId = (upiId || RESTAURANT.defaultUpi).trim();

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };
  return (
    <div className="confirm-screen">
      {!isCancelled && <Confetti active duration={2800} />}

      <div className="token-wrap">
        <div className="token-card">
          <div className="token-shine" aria-hidden="true" />
          {notifPerm === 'default' && (
            <div style={{ textAlign: 'center', marginBottom: '8px' }}>
              <button type="button" onClick={requestNotif} style={{ padding: '6px 12px', borderRadius: '999px', border: '1px solid #F5C542', background: 'rgba(245,197,66,0.16)', color: '#F5C542', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}>
                🔔 Tap to Enable Order Ready Alert
              </button>
            </div>
          )}
          <div className="check-ring" aria-hidden="true">
            <svg viewBox="0 0 52 52">
              <circle className="check-ring-bg" cx="26" cy="26" r="23" />
              <circle className="check-ring-line" cx="26" cy="26" r="23" />
              <path className="check-ring-mark" d={isCancelled ? 'M17 17 L35 35 M35 17 L17 35' : 'M14 27 l8 8 l16 -17'} />
            </svg>
          </div>
          <p className="token-label">{isCancelled ? 'Order Cancelled' : 'Your Token Number'}</p>
          <div className="token-big">
            <span className="token-hash">#</span>
            {liveOrder.token_number}
          </div>
          <div className="eta-pill">
            {isCancelled
              ? (cancelledBySelf ? '❌ Cancelled by you' : '❌ Cancelled by counter')
              : isOrderVerified
              ? '🍳 Order Verified · Preparing (15–20 mins)'
              : (isDelivery ? '⏳ Home Delivery — Pending Verification' : '⏳ Pay at Counter to Start Cooking')}
          </div>
        </div>
      </div>

      <div className="confirm-panel">
        {!isCancelled && !isPaid && currentStatus !== 'COMPLETED' && (
          <div
            style={{
              padding: '14px',
              marginBottom: '14px',
              borderRadius: '14px',
              background: 'rgba(245, 197, 66, 0.14)',
              border: '1.5px solid #F5C542',
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 800, color: isDelivery ? '#15803D' : '#F5C542', fontSize: '15px', marginBottom: '6px' }}>
              {isDelivery
                ? (liveOrder.payment_mode === 'UPI'
                    ? `📲 Pay ${rupee(liveOrder.total)} via UPI (Delivery)`
                    : `💵 Cash on Delivery (COD) — ${rupee(liveOrder.total)}`)
                : (liveOrder.payment_mode === 'UPI'
                    ? `📲 Pay ${rupee(liveOrder.total)} via UPI at Counter`
                    : `💵 Pay ${rupee(liveOrder.total)} Cash at Counter`)}
            </div>
            <p style={{ fontSize: '13px', opacity: 0.95, marginBottom: liveOrder.payment_mode === 'UPI' ? '10px' : '0' }}>
              {isDelivery ? (
                <>Our delivery rider will deliver your order (<strong>Token #{liveOrder.token_number}</strong>) and collect <strong>{rupee(liveOrder.total)}</strong> at your doorstep.</>
              ) : (
                <>Please pay at the counter and show <strong>Token #{liveOrder.token_number}</strong> so kitchen starts preparing your order.</>
              )}
            </p>
            {liveOrder.payment_mode === 'UPI' && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontSize: '13px', flexWrap: 'wrap' }}>
                <span>Counter UPI: <strong>{activeUpiId}</strong></span>
                <button
                  type="button"
                  onClick={copyUpi}
                  style={{
                    background: '#222',
                    color: '#F5C542',
                    border: '1px solid #F5C542',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  {copied ? '✓ Copied' : 'Copy UPI'}
                </button>
              </div>
            )}
          </div>
        )}

        {!isCancelled && (
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
            {getSteps(isDelivery).map((s, i) => (
              <div
                key={s.key}
                className={`progress-step ${i <= stepIndex ? 'done' : ''} ${
                  i === stepIndex ? 'current' : ''
                }`}
              >
                <span className="ps-dot">
                  {i < stepIndex ? '✓' : <span className="ps-ico">{s.icon}</span>}
                </span>
                <span className="ps-label">{s.label}</span>
              </div>
            ))}
          </div>
        )}

        <p className="track-hint">
          {isCancelled
            ? (cancelledBySelf ? '❌ You cancelled this order within the 2-minute window. No payment was charged.' : '❌ This order was cancelled by the restaurant. Please contact the counter if you need help.')
            : currentStatus === 'READY'
            ? (isDelivery ? '🛵 Your order is ready & out for delivery to your address!' : '🔔 Your order is ready — please collect it at the counter.')
            : currentStatus === 'COMPLETED'
            ? '✅ Order completed. Thank you, enjoy your meal!'
            : !isPaid
            ? (isDelivery ? '⏳ Home Delivery order received! Waiting for restaurant verification before kitchen starts.' : '⏳ Waiting for counter payment verification. Kitchen starts once you pay at counter!')
            : '🍳 Payment verified! Kitchen is preparing your order.'}
        </p>

        <div className="confirm-summary">
          <div className="cs-row">
            <span>Name</span>
            <strong>{cleanName}</strong>
          </div>
          <div className="cs-row">
            <span>Type</span>
            <strong>
              {isDelivery
                ? '🛵 Home Delivery'
                : isPack
                ? '🥡 Pack / Takeaway'
                : '🍽️ Eat Here'}
            </strong>
          </div>
          {isDelivery && parsedAddr && (
            <div className="cs-row">
              <span>Address</span>
              <strong style={{ textAlign: 'right', maxWidth: '65%' }}>📍 {parsedAddr}</strong>
            </div>
          )}
          <div className="cs-row">
            <span>Payment</span>
            <strong>
              {isPaid
                ? `✅ ${liveOrder.payment_mode === 'UPI' ? 'UPI' : 'Cash'} Paid (Verified)`
                : isDelivery
                ? `💵 ${liveOrder.payment_mode === 'UPI' ? 'UPI on Delivery' : 'Cash on Delivery (COD)'}`
                : `⏳ Pay ${liveOrder.payment_mode === 'UPI' ? 'UPI' : 'Cash'} at Counter (Pending)`}
            </strong>
          </div>
          <ul className="summary-list">
            {(liveOrder.items || []).map((c) => (
              <li key={c.id}>
                <span className="sum-name">
                  {c.qty} × {c.name}
                </span>
                <span className="sum-price">{rupee(c.qty * c.price)}</span>
              </li>
            ))}
          </ul>
          <div className="cs-total">
            <span>Total</span>
            <strong>{rupee(liveOrder.total)}</strong>
          </div>
        </div>

        <a className="btn btn-gold w-full" href={`tel:${RESTAURANT.phoneTel}`}>
          📞 Need help? Call {RESTAURANT.phoneDisplay}
        </a>
        {!isCancelled && !isPaid && currentStatus === 'PREPARING' && (
          <div style={{ textAlign: 'center', marginTop: '4px' }}>
            {secsLeft > 0 ? (
              <button
                type="button"
                className="btn w-full"
                disabled={cancelling}
                onClick={handleCustomerCancel}
                style={{
                  background: 'rgba(239, 68, 68, 0.14)',
                  border: '1.5px solid #ef4444',
                  color: '#fca5a5',
                  fontWeight: 800,
                }}
              >
                {cancelling
                  ? 'Cancelling...'
                  : '✕ Cancel Order (' + Math.floor(secsLeft / 60) + ':' + String(secsLeft % 60).padStart(2, '0') + ' left)'}
              </button>
            ) : (
              <div style={{ fontSize: '12px', opacity: 0.72, padding: '6px' }}>
                🔒 2-minute cancel window closed — Kitchen is preparing your order.
              </div>
            )}
            {cancelErr && <div style={{ color: '#ff6b6b', fontSize: '12px', marginTop: '4px' }}>{cancelErr}</div>}
          </div>
        )}

        {onNewOrder && (
          <button type="button" className="btn btn-ghost w-full" onClick={onNewOrder}>
            + Place another order
          </button>
        )}
      </div>
    </div>
  );
}
