import React, { useEffect, useRef } from 'react';

// Lightweight, dependency-free canvas confetti burst (60fps, ~2.6s).
export default function Confetti({ active = true, duration = 2600 }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!active) return undefined;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = (canvas.width = Math.floor(canvas.clientWidth * dpr));
    const h = (canvas.height = Math.floor(canvas.clientHeight * dpr));

    const COLORS = ['#E23744', '#F59E0B', '#0F8A3C', '#2563EB', '#FBBF24', '#EC4899'];
    const N = window.innerWidth < 520 ? 90 : 150;
    const parts = Array.from({ length: N }, () => ({
      x: Math.random() * w,
      y: Math.random() * -h * 0.6 - 10,
      r: (7 + Math.random() * 9) * dpr,
      vx: (Math.random() - 0.5) * 3 * dpr,
      vy: (2.4 + Math.random() * 4) * dpr,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.28,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      rect: Math.random() < 0.6,
    }));

    let raf = 0;
    const t0 = performance.now();
    const fadeFrom = duration - 700;

    const tick = (t) => {
      const el = t - t0;
      ctx.clearRect(0, 0, w, h);
      const alpha = el > fadeFrom ? Math.max(0, 1 - (el - fadeFrom) / 700) : 1;

      for (let i = 0; i < parts.length; i += 1) {
        const p = parts[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05 * dpr;
        p.rot += p.vr;
        if (p.y > h + 40 * dpr) {
          p.y = -20 * dpr;
          p.x = Math.random() * w;
          p.vy = (2.4 + Math.random() * 4) * dpr;
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.rect) ctx.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * 0.62);
        else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (el < duration) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, duration]);

  return <canvas ref={ref} className="confetti-canvas" aria-hidden="true" />;
}
