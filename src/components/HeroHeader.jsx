import React from 'react';
import { Phone, Star } from 'lucide-react';
import { RESTAURANT } from '../lib/format.js';
import CrownCrest from './CrownCrest.jsx';

export default function HeroHeader({ shopOpen }) {
  return (
    <header className="hero">
      <div className="hero-bg" aria-hidden="true">
        <span className="hero-orb hero-orb-a" />
        <span className="hero-orb hero-orb-b" />
        <span className="hero-grid" />
      </div>

      <div className="hero-content">
        <div className="hero-toprow">
          <span className="hero-chip">🌿 100% PURE VEG</span>
          <a className="hero-call-fab" href={`tel:${RESTAURANT.phoneTel}`} aria-label={`Call ${RESTAURANT.phoneDisplay}`}>
            <Phone size={19} strokeWidth={2.4} />
          </a>
        </div>

        <div className="hero-crest" aria-hidden="true">
          <CrownCrest size={34} />
        </div>

        <h1 className="hero-title">{RESTAURANT.name}</h1>
        <p className="hero-subtitle" style={{ color: "#15803D", fontWeight: 800 }}>🌿 100% PURE VEG · EXCELLENCE IN EVERY BITE</p>
        <p className="hero-sub">
          <span className="hero-pin" aria-hidden="true">📍</span>
          {RESTAURANT.addressLine}
        </p>

        <div className="hero-badges">
          <span className="hero-rating">
            <b>
              <Star size={13} strokeWidth={3} aria-hidden="true" />
              {RESTAURANT.rating}
            </b>
            <em>• {RESTAURANT.prepShort}</em>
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

        <p className="hero-delivery">
          <span aria-hidden="true">🛵</span> FREE DELIVERY IN RURKA KALAN (MIN ₹150) · OUTSIDE MIN ₹250
        </p>

        <a className="hero-call-btn" href={`tel:${RESTAURANT.phoneTel}`}>
          <Phone size={15} strokeWidth={2.6} aria-hidden="true" /> Call {RESTAURANT.phoneDisplay}
        </a>
      </div>
    </header>
  );
}
