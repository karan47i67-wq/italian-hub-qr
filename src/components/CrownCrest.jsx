import React from 'react';
export default function CrownCrest({ size = 48 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: 14, background: 'linear-gradient(135deg, #16A34A, #14532D)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: Math.round(size * 0.62), boxShadow: '0 6px 16px rgba(22,163,74,0.28)' }}>
      🍕
    </div>
  );
}