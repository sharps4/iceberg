import React from 'react';
import MiniBerg from './MiniBerg';

const STREAKS = Array.from({ length: 14 }, (_, i) => ({
  left: 4 + ((i * 61) % 92),
  delay: (i % 7) * 0.045,
  length: 12 + ((i * 17) % 26)
}));

/**
 * Le voile de la traversée : l'eau se referme, l'iceberg visé grossit depuis le
 * noir (plongée) ou s'éloigne (remontée).
 */
export default function DiveOverlay({ phase, event }) {
  if (phase === 'idle' || !event) return null;

  return (
    <div className={`dive dive--${phase}`} style={{ '--accent': event.accent }} aria-hidden="true">
      <div className="dive__veil" />

      <div className="dive__streaks">
        {STREAKS.map((streak, i) => (
          <span
            key={i}
            style={{
              left: `${streak.left}%`,
              '--delay': `${streak.delay}s`,
              '--len': `${streak.length}vh`
            }}
          />
        ))}
      </div>

      <div className="dive__berg">
        <MiniBerg accent={event.accent} />
      </div>

      <p className="dive__label">
        <span className="dive__label-name">{event.title}</span>
        <span className="dive__label-depth">
          {phase === 'in'
            ? `-${event.layers[0].depth.toLocaleString('fr-FR')} m`
            : 'remontée'}
        </span>
      </p>
    </div>
  );
}
