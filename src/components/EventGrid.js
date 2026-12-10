import React from 'react';
import MiniBerg from './MiniBerg';

/**
 * Les autres icebergs, aperçus depuis le fond du grand : chacun dérive plus
 * loin et bien plus bas. Un clic déclenche la plongée.
 */
export default function EventGrid({ evenements, onDive, nouveaux, nouvellesParEvenement }) {
  if (!evenements.length) return null;

  return (
    <section className="derive" aria-labelledby="derive-titre">
      <div className="derive__inner">
        <div className="derive__head" data-reveal>
          <p className="derive__eyebrow">Au-delà du grand bloc</p>
          <h2 className="derive__title" id="derive-titre">
            Ils dérivent plus loin
          </h2>
          <p className="derive__text">
            Certains événements sont trop profonds pour tenir dans un seul palier.
            Ils ont leur propre iceberg.
          </p>
        </div>

        <ul className="derive__list">
          {evenements.map((evenement, index) => {
            const items = evenement.layers.reduce((n, layer) => n + layer.items.length, 0);
            const fond = evenement.layers[evenement.layers.length - 1].depth;
            const nouveau = Boolean(nouveaux?.has(evenement.id));
            const ajouts = nouvellesParEvenement?.[evenement.id] || 0;

            return (
              <li key={evenement.id} data-reveal style={{ '--i': index }}>
                <button
                  type="button"
                  className="derive__card"
                  aria-label={`Plonger vers l'iceberg ${evenement.title}`}
                  style={{ '--accent': evenement.accent }}
                  onClick={() => onDive(evenement.id)}
                >
                  <span className="derive__card-berg">
                    <MiniBerg accent={evenement.accent} />
                  </span>

                  <span className="derive__card-body">
                    {(nouveau || ajouts > 0) && (
                      <span className="derive__card-nouveau">
                        {nouveau ? 'Nouveau' : `${ajouts} nouveauté${ajouts > 1 ? 's' : ''}`}
                      </span>
                    )}
                    <span className="derive__card-name">{evenement.title}</span>
                    {evenement.date && (
                      <span className="derive__card-date">{evenement.date}</span>
                    )}
                    <span className="derive__card-caption">{evenement.caption}</span>
                    <span className="derive__card-meta">
                      {evenement.layers.length} paliers · {items} entrées · fond à{' '}
                      {`-${fond.toLocaleString('fr-FR')} m`}
                    </span>
                  </span>

                  <span className="derive__card-go">
                    Plonger
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 4v14m0 0l-6-6m6 6l6-6" />
                    </svg>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
