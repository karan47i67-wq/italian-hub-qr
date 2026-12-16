import React from 'react';
import { RESTAURANT } from '../lib/format.js';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.timer = null;
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err, info) {
    console.error('[ItalianHub ErrorBoundary]', err, info);
    this.timer = setTimeout(() => {
      try {
        window.location.reload();
      } catch (_) {}
    }, 3500);
  }

  componentWillUnmount() {
    if (this.timer) clearTimeout(this.timer);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px', textAlign: 'center', background: '#FAF9F6', color: '#111827', fontFamily: 'system-ui, sans-serif' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>🍕</div>
          <h2 style={{ fontSize: '20px', fontWeight: 900, marginBottom: '8px', color: '#14532D' }}>Refreshing Menu...</h2>
          <p style={{ fontSize: '14px', color: '#4B5563', maxWidth: '340px', marginBottom: '18px' }}>
            Reconnecting to <strong>{RESTAURANT.name}</strong> kitchen. Need instant help? Call{' '}
            <a href={`tel:${RESTAURANT.phoneTel}`} style={{ color: '#16A34A', fontWeight: 800 }}>{RESTAURANT.phoneDisplay}</a>
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ padding: '12px 24px', borderRadius: '12px', border: 'none', background: '#16A34A', color: '#FFFFFF', fontWeight: 800, fontSize: '15px', cursor: 'pointer' }}
          >
            ↻ Reload Now
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
