import React from 'react';
import { Leaf, Phone, Star } from 'lucide-react';
import { RESTAURANT } from '../lib/format.js';

export default function HeroHeader({ shopOpen }) {
  return (
    <header className="hero" style={{ textAlign: 'center', padding: '18px 16px 22px' }}>
      <div className="hero-bg" aria-hidden="true">
        <span className="hero-orb hero-orb-a" />
        <span className="hero-orb hero-orb-b" />
        <div className="hero-pizza-layer">
          <img className="hero-pizza-item hero-pizza-1" src="/pizzas/p1.jpeg" alt="" />
          <img className="hero-pizza-item hero-pizza-2" src="/pizzas/p2.jpeg" alt="" />
          <img className="hero-pizza-item hero-pizza-3" src="/pizzas/p3.jpeg" alt="" />
          <img className="hero-pizza-item hero-pizza-4" src="/pizzas/p4.jpeg" alt="" />
          <img className="hero-pizza-item hero-pizza-5" src="/pizzas/p5.jpeg" alt="" />
          <img className="hero-pizza-item hero-pizza-6" src="/pizzas/p6.jpeg" alt="" />
          <img className="hero-pizza-item hero-pizza-7" src="/pizzas/p7.webp" alt="" />
          <img className="hero-pizza-item hero-pizza-8" src="/pizzas/p7.webp" alt="" />
        </div>
        
        
        
      </div>

      <div className="hero-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
        <a
          className="hero-call-fab"
          href={`tel:${RESTAURANT.phoneTel}`}
          aria-label={`Call ${RESTAURANT.phoneDisplay}`}
          style={{ position: 'absolute', top: 0, right: 0 }}
        >
          <Phone size={18} strokeWidth={2.4} />
        </a>

        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: 'linear-gradient(135deg, #16A34A, #14532D)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            margin: '4px auto 10px',
            boxShadow: '0 8px 20px rgba(22, 163, 74, 0.28)',
          }}
        >
          🍕
        </div>

        <span
          className="hero-chip"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            margin: '0 auto 8px',
          }}
        >
          <Leaf size={13} strokeWidth={2.6} /> 100% PURE VEG
        </span>

        <h1
          className="hero-title"
          style={{
            fontSize: 'clamp(26px, 7.2vw, 38px)',
            lineHeight: 1.12,
            margin: '0 0 6px',
            textAlign: 'center',
          }}
        >
          {RESTAURANT.name}
        </h1>

        <p
          className="hero-subtitle"
          style={{
            color: '#15803D',
            fontWeight: 800,
            fontSize: '12.5px',
            letterSpacing: '0.05em',
            margin: '0 0 8px',
            textAlign: 'center',
          }}
        >
          🌿 100% PURE VEG · EXCELLENCE IN EVERY BITE
        </p>

        <p className="hero-sub" style={{ justifyContent: 'center', textAlign: 'center', margin: '0 0 12px' }}>
          <span className="hero-pin" aria-hidden="true">📍</span>
          {RESTAURANT.addressLine}
        </p>

        <div className="hero-badges" style={{ justifyContent: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <span
            className="hero-rating"
            style={{
              background: '#FFFFFF',
              border: '1.5px solid rgba(22, 163, 74, 0.25)',
              color: '#1F2937',
              padding: '6px 12px',
              borderRadius: '999px',
            }}
          >
            <b style={{ color: '#16A34A' }}>
              <Star size={13} strokeWidth={3} aria-hidden="true" />
              {RESTAURANT.rating}
            </b>
            <em style={{ color: '#4B5563', fontStyle: 'normal', fontWeight: 700 }}> • {RESTAURANT.prepShort}</em>
          </span>
          {shopOpen ? (
            <span className="hero-open">
              <span className="pulse-dot" aria-hidden="true" />
              OPEN NOW
            </span>
          ) : (
            <span className="hero-closed">
              <span className="pulse-dot dim" aria-hidden="true" />
              CLOSED
            </span>
          )}
        </div>

        <p
          className="hero-delivery"
          style={{
            background: '#ECFDF5',
            border: '1px solid rgba(22, 163, 74, 0.3)',
            color: '#15803D',
            fontWeight: 800,
            fontSize: '12px',
            padding: '8px 12px',
            borderRadius: '12px',
            margin: '0 0 12px',
            textAlign: 'center',
          }}
        >
          <span aria-hidden="true">🛵</span> FREE DELIVERY IN RURKA KALAN (MIN ₹150) · OUTSIDE MIN ₹250
        </p>

        <a className="hero-call-btn" href={`tel:${RESTAURANT.phoneTel}`} style={{ margin: '0 auto' }}>
          <Phone size={15} strokeWidth={2.6} aria-hidden="true" /> Call {RESTAURANT.phoneDisplay}
        </a>
      </div>
    </header>
  );
}
