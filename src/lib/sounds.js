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

// Crisp, premium UI tap sound for every button tap on Customer Page
export function playTapSound() {
  try {
    const ctx = unlockAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch (_) {}
}

// Celebratory 4-note chime when Customer Order is placed
export function playOrderDoneSound() {
  try {
    const ctx = unlockAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.095);
      gain.gain.setValueAtTime(0.001, now + i * 0.095);
      gain.gain.linearRampToValueAtTime(0.32, now + i * 0.095 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.095 + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.095);
      osc.stop(now + i * 0.095 + 0.48);
    });
  } catch (_) {}
}

// 4x Loud Kitchen Bell Alarm for Staff Panel when new order arrives
export function playStaffBell4x() {
  try {
    const ctx = unlockAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let rep = 0; rep < 4; rep++) {
      const base = now + rep * 0.48;
      [880, 1174.66].forEach((freq, j) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, base + j * 0.14);
        gain.gain.setValueAtTime(0.001, base + j * 0.14);
        gain.gain.linearRampToValueAtTime(0.45, base + j * 0.14 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, base + j * 0.14 + 0.36);
        osc.connect(gain).connect(ctx.destination);
        osc.start(base + j * 0.14);
        osc.stop(base + j * 0.14 + 0.38);
      });
    }
  } catch (_) {}
}
