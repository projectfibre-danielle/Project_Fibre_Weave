import React from 'react';

// Ball of yarn icon sized and stroked to match Lucide icons across buttons and links.
export default function YarnBallIcon({ className = 'h-4 w-4', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="M5.5 6.8c3.6 1.2 7.4 4.2 9.9 8.7" />
      <path d="M4.2 12.2c4.2-1.8 9.2-1.2 13.7 1.8" />
      <path d="M9.2 3.3c1.8 4.2 1.2 9.2-1.8 13.7" />
      <path d="M13.5 3.6c-1.1 3.8-3.8 7-7.7 9" />
      <path d="M16.8 16.5c1.5 1.8 3.2 2.4 4.7 1.5" />
    </svg>
  );
}
