import React from 'react';

// Hand-authored royal crest: a gold crown above a fork & spoon.
// Pure vector, no external assets. Inherits currentColor from its gold tile.
export default function CrownCrest({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* crown */}
      <path d="M15 20 L17 9 L22.5 15.5 L24 7 L25.5 15.5 L31 9 L33 20 Z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="18" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="24" cy="5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="30" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
      {/* fork */}
      <path d="M16 41 L16 31" strokeWidth="2.2" />
      <path d="M19.5 41 L19.5 31" strokeWidth="2.2" />
      <path d="M15 24 Q17.75 21 20.5 24 L19.5 31 L16 31 Z" fill="currentColor" stroke="none" />
      {/* spoon */}
      <path d="M32 41 L32 25" strokeWidth="2.2" />
      <ellipse cx="32" cy="23" rx="3.6" ry="4.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
