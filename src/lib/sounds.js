let audioCtx = null;

export function unlockAudioCtx() {
  try {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch (_) {
    return null;
  }
}

export function playTapSound() {
  try {
    const ctx = unlockAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.04);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (_) {}
}

export function playOrderDoneSound() {
  try {
    const ctx = unlockAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.001, now + i * 0.085);
      gain.gain.linearRampToValueAtTime(0.28, now + i * 0.085 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.42);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.45);
    });
  } catch (_) {}
}

// Melodious 3-chime Restaurant Bell (plays ONLY when a brand-new order arrives)
export function playStaffBell4x() {
  try {
    const ctx = unlockAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [
      { f: 659.25, t: 0.00 },
      { f: 880.00, t: 0.14 },
      { f: 1174.66, t: 0.28 },
      { f: 659.25, t: 0.55 },
      { f: 880.00, t: 0.69 },
      { f: 1174.66, t: 0.83 },
      { f: 1318.51, t: 1.00 },
    ];
    notes.forEach(({ f, t }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + t);
      gain.gain.setValueAtTime(0.001, now + t);
      gain.gain.linearRampToValueAtTime(0.36, now + t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.48);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.50);
    });
  } catch (_) {}
}
