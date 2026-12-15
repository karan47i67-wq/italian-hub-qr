import React from 'react';
import { RESTAURANT } from '../lib/format.js';

// Catches any render/runtime error anywhere below and shows a friendly,
// actionable banner instead of a blank white screen.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    try {
      window.location.reload();
    } catch {
      /* ignore */
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="crash-screen">
          <div className="crash-card">
            <div className="crash-emoji" aria-hidden="true">
              🍕
            </div>
            <h1>{RESTAURANT.name}</h1>
            <p className="crash-msg">{this.state.error ? String(this.state.error.message || this.state.error) : "Network slow — please call " + RESTAURANT.phoneDisplay}</p>
            <a className="btn btn-gold" href={`tel:${RESTAURANT.phoneTel}`}>
              📞 Call {RESTAURANT.phoneDisplay}
            </a>
            <button type="button" className="btn btn-ghost" onClick={this.handleReload}>
              ↻ Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
