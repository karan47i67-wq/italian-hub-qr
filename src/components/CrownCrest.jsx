import React from 'react';
export default function CrownCrest({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <rect width="64" height="64" rx="18" fill="#16A34A" />
      <circle cx="32" cy="34" r="18" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3" />
      <circle cx="26" cy="29" r="2.5" fill="#DC2626" />
      <circle cx="38" cy="31" r="2.5" fill="#DC2626" />
      <circle cx="31" cy="40" r="2.5" fill="#DC2626" />
      <circle cx="37" cy="39" r="2" fill="#16A34A" />
      <path d="M32 10C38 10 43 14 41 20C35 21 31 17 32 10Z" fill="#86EFAC" />
    </svg>
  );
}