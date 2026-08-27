import React, { useMemo } from 'react';

const COUNT = 22;

/**
 * Bulles décoratives, générées une seule fois (pas de re-random à chaque rendu).
 */
export default function Bubbles() {
  const bubbles = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => ({
        left: (i * 37) % 100,
        size: 3 + ((i * 13) % 9),
        duration: 14 + ((i * 7) % 16),
        delay: -((i * 3.1) % 20),
        drift: ((i % 5) - 2) * 18
      })),
    []
  );

  return (
    <div className="bubbles" aria-hidden="true">
      {bubbles.map((bubble, i) => (
        <span
          key={i}
          className="bubble"
          style={{
            left: `${bubble.left}%`,
            width: `${bubble.size}px`,
            height: `${bubble.size}px`,
            animationDuration: `${bubble.duration}s`,
            animationDelay: `${bubble.delay}s`,
            '--drift': `${bubble.drift}px`
          }}
        />
      ))}
    </div>
  );
}
