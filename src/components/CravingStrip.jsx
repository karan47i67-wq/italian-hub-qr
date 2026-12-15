import React from 'react';
import { Flame } from 'lucide-react';
import { photoFor } from '../lib/foodPhotos.js';
import { isVeg, rupee } from '../lib/format.js';

// Crowd-favourite dishes surfaced as a 1-tap swipeable strip.
const CRAVING_NAMES = [
  'Veggie Burger',
  'Veg Momos',
  'Cheese Margherita 8"',
  'Tandoori Chicken Half',
  'Butter Chicken Half (Bone)',
  'Cold Coffee',
];

export default function CravingStrip({ items, qtyOf, onQuickAdd, onRemove, disabled }) {
  const picks = CRAVING_NAMES.map((name) => items.find((it) => it.name === name)).filter(Boolean);
  if (!picks.length) return null;

  return (
    <section className="cravings" aria-label="Most ordered — hot cravings">
      <h2 className="cravings-title">
        <span className="cravings-flame" aria-hidden="true">
          <Flame size={17} strokeWidth={2.6} />
        </span>
        Most Ordered · Hot Cravings
      </h2>
      <div className="cravings-track">
        {picks.map((it) => {
          const qty = qtyOf(it.id);
          const photo = photoFor(it);
          return (
            <article key={it.id} className="crave-card">
              {photo && (
                <img className="crave-photo" src={photo} alt="" width="76" height="76" loading="lazy" decoding="async" />
              )}
              <span className={`crave-dot ${isVeg(it) ? 'veg' : 'nonveg'}`} aria-hidden="true" />
              <h3 className="crave-name">{it.name}</h3>
              <span className="crave-price">{rupee(it.price)}</span>
              {qty === 0 ? (
                <button
                  type="button"
                  className="crave-add"
                  onClick={() => onQuickAdd(it)}
                  disabled={disabled}
                  aria-label={`Quick add ${it.name}`}
                >
                  + Quick Add
                </button>
              ) : (
                <div className="crave-stepper" role="group" aria-label={`${it.name} quantity`}>
                  <button type="button" className="crave-step" onClick={() => onRemove(it.id)} aria-label="Remove one">
                    −
                  </button>
                  <span className="crave-qty">{qty}</span>
                  <button type="button" className="crave-step" onClick={() => onQuickAdd(it)} disabled={disabled} aria-label="Add one">
                    +
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
