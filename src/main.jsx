import { playTapSound, unlockAudioCtx } from './lib/sounds.js';
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister())).catch(() => {});
}
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './index.css';

// Global safety net: any unhandled error is logged, never a blank screen.
window.addEventListener('error', (e) => console.error('[window.error]', e?.message || e));
window.addEventListener('unhandledrejection', (e) => console.error('[unhandledrejection]', e?.reason));

const container = document.getElementById('root');
createRoot(container).render(
  <ErrorBoundary>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ErrorBoundary>
);

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (e) => {
    unlockAudioCtx();
    if (!window.location.pathname.startsWith('/staff') && e.target && e.target.closest('button')) {
      playTapSound();
    }
  }, { passive: true });
}
