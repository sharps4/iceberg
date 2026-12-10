import React from 'react';
import LayerSection from './LayerSection';
import MiniBerg from './MiniBerg';

/**
 * Un iceberg d'événement : même grammaire que le grand, mais la descente
 * commence déjà en profondeur et le fond n'est jamais très loin.
 */
export default function EventView({ evenement, onSelect, onBack, nouvelles }) {
  const items = evenement.layers.reduce((total, layer) => total + layer.items.length, 0);
  const depart = evenement.layers[0].depth;
  const fond = evenement.layers[evenement.layers.length - 1].depth;

  return (
    <>
      <header
        className="evenement"
        data-depth-origin
        style={{
          '--accent': evenement.accent,
          '--water-from': evenement.from,
          '--water-to': evenement.layers[0].from
        }}
      >
        <span className="evenement__glow" aria-hidden="true" />

        <div className="evenement__inner">
          <div className="evenement__berg">
            <MiniBerg accent={evenement.accent} />
          </div>

          <p className="evenement__eyebrow">
            <span className="evenement__eyebrow-dot" />
            Iceberg d&apos;événement · déjà à{' '}
            {`-${depart.toLocaleString('fr-FR')} m`}
          </p>

          <h1 className="evenement__title">{evenement.title}</h1>
          {evenement.date && <p className="evenement__date">{evenement.date}</p>}
          <p className="evenement__caption">{evenement.caption}</p>

          <dl className="evenement__stats">
            <div>
              <dt>Paliers</dt>
              <dd>{evenement.layers.length}</dd>
            </div>
            <div>
              <dt>Entrées</dt>
              <dd>{items}</dd>
            </div>
            <div>
              <dt>Fond</dt>
              <dd>
                {fond.toLocaleString('fr-FR')}
                <small>m</small>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      {evenement.layers.map((layer) => (
        <LayerSection key={layer.id} layer={layer} onSelect={onSelect} nouvelles={nouvelles} />
      ))}

      <footer className="bedrock" style={{ '--accent': evenement.accent }}>
        <div className="bedrock__inner" data-reveal>
          <p className="bedrock__depth">-{fond.toLocaleString('fr-FR')} m</p>
          <h2 className="bedrock__title">Fin de l&apos;événement</h2>
          <p className="bedrock__text">
            Cet iceberg-ci est fini. Le grand est toujours au-dessus.
          </p>
          <button type="button" className="bedrock__up" onClick={onBack}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20V6m0 0l-6 6m6-6l6 6" />
            </svg>
            Remonter vers l&apos;iceberg principal
          </button>
        </div>
      </footer>
    </>
  );
}
