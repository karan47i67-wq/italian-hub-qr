import React, { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import { photoFor } from '../lib/foodPhotos.js';
import { isVeg, rupee } from '../lib/format.js';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';

const DEFAULT_HOT_NAMES = [
  'Margherita Pizza (Regular)',
  'Farm House Pizza (Regular)',
  'Cheese Burger',
  'White Sauce Pasta (Regular)',
  'Peri Peri Fries',
  'Cold Coffee',
];

export default function CravingStrip({ items, qtyOf, onQuickAdd, onRemove, disabled }) {
  const [hotNames, setHotNames] = useState(DEFAULT_HOT_NAMES);

  useEffect(() => {
    let cancelled = false;
    async function loadHot() {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.from('app_settings').select('hot_items').eq('id', 1).maybeSingle();
          if (!cancelled && data && Array.isArray(data.hot_items)) {
            setHotNames(data.hot_items);
            try { localStorage.setItem('ih_hot_items', JSON.stringify(data.hot_items)); } catch {}
            return;
          }
        }
      } catch {}
      try {
        const cached = JSON.parse(localStorage.getItem('ih_hot_items') || 'null');
        if (!cancelled && Array.isArray(cached)) setHotNames(cached);
      } catch {}
    }
    loadHot();
    const iv = setInterval(loadHot, 8000);
    return () => { cancelled = true; clearInterval(iv); };
  }, []);

  const picks = hotNames.map((name) => items.find((it) => it.name === name)).filter(Boolean);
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
