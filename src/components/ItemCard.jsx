import React, { useRef, useState } from 'react';
import { describe } from '../lib/dishes.js';
import { photoFor } from '../lib/foodPhotos.js';
import { isBestseller, isVeg, rupee } from '../lib/format.js';

function FssaiIcon({ veg }) {
  return veg ? (
    <svg className="fssai veg" viewBox="0 0 24 24" aria-label="Veg" role="img">
      <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="4.6" fill="currentColor" />
    </svg>
  ) : (
    <svg className="fssai nonveg" viewBox="0 0 24 24" aria-label="Non-Veg" role="img">
      <rect x="2.5" y="2.5" width="19" height="19" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M12 6.6 L17.4 16.4 L6.6 16.4 Z" fill="currentColor" />
    </svg>
  );
}

// Appetite micro-badges — most specific match wins (first in the list).
const MICRO_BADGES = [
  [/chilli|chilly|manchurian|schezwan|achari|spicy|peri/, '🌶️ Spicy Favorite'],
  [/margherita|cheese|paneer|malai|butter chicken|dal makhani|creamy/, '🧀 Extra Cheesy'],
  [/momos|tandoori|kebab|kabab|lollipop|seekh|afghani/, '🔥 Hot & Fresh'],
  [/biryani|burger|pizza|sandwich|wrap|pasta|noodle|shake|mojito|coffee|fry/, '⭐ Must Try'],
];

function microBadge(item) {
  const name = (item?.name || '').toLowerCase();
  for (const [re, label] of MICRO_BADGES) {
    if (re.test(name)) return label;
  }
  return null;
}

export default function ItemCard({ item, qty, onAdd, onRemove, disabled }) {
  const [ringKey, setRingKey] = useState(0);
  const [pop, setPop] = useState(false);
  const timer = useRef(null);

  const veg = isVeg(item);
  const best = isBestseller(item);
  const photo = item.image_url || photoFor(item);
  const badge = microBadge(item);

  const fire = () => {
    setRingKey((k) => k + 1);
    setPop(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPop(false), 460);
  };

  const handleAdd = () => {
    const res = onAdd(item);
    if (res && res.ok === false) return;
    fire();
  };

  return (
    <li className={`food-card ${veg ? 'is-veg' : 'is-nonveg'} ${pop ? 'pop' : ''}`}>
      {photo && (
        <img
          className="fc-photo"
          src={photo}
          alt=""
          width="96"
          height="96"
          loading="lazy"
          decoding="async"
        />
      )}

      <div className="fc-body">
        <div className="fc-tags">
          <FssaiIcon veg={veg} />
          {best && <span className="fc-best">★ Bestseller</span>}
          {badge && <span className="fc-badge">{badge}</span>}
          {item.service_mode === 'DINE_IN_ONLY' && <span className="fc-badge" style={{ background: '#fef3c7', color: '#92400e' }}>🍽️ Dine-In Only</span>}
        </div>
        <h3 className="fc-name">{item.name}</h3>
        <p className="fc-desc">{describe(item)}</p>
        <div className="fc-price">
          <span className="fc-rupee">{rupee(item.price)}</span>
        </div>
      </div>

      <div className="fc-action">
        {qty === 0 ? (
          <button type="button" className="add-btn" onClick={handleAdd} disabled={disabled} aria-label={`Add ${item.name}`}>
            <span key={ringKey} className="tap-ring" aria-hidden="true" />
            ADD<span className="add-plus">+</span>
          </button>
        ) : (
          <div className="stepper" role="group" aria-label={`${item.name} quantity`}>
            <button type="button" className="step-btn" onClick={() => onRemove(item.id)} aria-label="Remove one">
              −
            </button>
            <span className="step-qty">
              <span key={qty} className="roll">
                {qty}
              </span>
            </span>
            <button type="button" className="step-btn" onClick={handleAdd} disabled={disabled} aria-label="Add one">
              +
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
