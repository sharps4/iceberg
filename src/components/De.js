import React from 'react';

/** Un dé à cinq points, pour les boutons « au hasard ». */
export default function De() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="de">
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <circle cx="9" cy="9" r="1.2" />
      <circle cx="15" cy="9" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="9" cy="15" r="1.2" />
      <circle cx="15" cy="15" r="1.2" />
    </svg>
  );
}
