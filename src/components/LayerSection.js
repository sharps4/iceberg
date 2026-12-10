import React from 'react';
import { assetUrl, entryFlags } from '../utils/media';

export default function LayerSection({ layer, onSelect, nouvelles }) {
  return (
    <section
      id={`palier-${layer.id}`}
      className="palier"
      aria-labelledby={`palier-${layer.id}-titre`}
      style={{
        '--accent': layer.accent,
        '--water-from': layer.from,
        '--water-to': layer.to,
        '--darkness': layer.level / 7
      }}
    >
      {layer.level <= 2 && <span className="palier__rays" aria-hidden="true" />}

      <div className="palier__inner">
        <div className="palier__head" data-reveal>
          <figure className={`hublot${layer.image ? '' : ' hublot--vide'}`}>
            {layer.image ? (
              <img src={assetUrl(layer.image)} alt={`Portrait ${layer.title}`} loading="lazy" />
            ) : (
              // Un palier sans image : on affiche son numéro plutôt qu'un trou.
              <span className="hublot__numero" aria-hidden="true">
                {String(layer.level).padStart(2, '0')}
              </span>
            )}
            <span className="hublot__ring" aria-hidden="true" />
            <span className="hublot__glare" aria-hidden="true" />
          </figure>

          <div className="palier__meta">
            <p className="palier__level">
              Palier {String(layer.level).padStart(2, '0')}
              <span className="palier__depth">-{layer.depth.toLocaleString('fr-FR')} m</span>
            </p>
            <h2 className="palier__title" id={`palier-${layer.id}-titre`}>
              {layer.title}
            </h2>
            <p className="palier__caption">{layer.caption}</p>
            <p className="palier__count">
              {layer.items.length} entrées
            </p>
          </div>
        </div>

        <ul className="cards">
          {layer.items.map((item, index) => {
            const flags = entryFlags(item);
            const nouvelle = Boolean(item.id && nouvelles?.has(item.id));
            const extras = [
              flags.hasEvent && 'son propre iceberg',
              flags.hasImage && 'image',
              flags.hasAudio && 'son',
              flags.hasLink && 'lien'
            ].filter(Boolean);

            return (
              <li
                key={`${layer.id}-${index}`}
                className="cards__cell"
                data-reveal
                style={{ '--i': index }}
              >
                <span className="cards__float" style={{ '--drift': `${(index % 5) * 0.7}s` }}>
                  <button
                    type="button"
                    className={`card${flags.hasEvent ? ' card--evenement' : ''}${
                      nouvelle ? ' card--nouvelle' : ''
                    }`}
                    data-entree={item.id}
                    onClick={() => onSelect(item, layer)}
                  >
                    <span className="card__index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="card__body">
                      {nouvelle && <span className="card__nouveau">Nouveau</span>}
                      <span className="card__title">{item.title}</span>
                      {extras.length > 0 && (
                        <span className="card__badges">
                          {flags.hasEvent && <Badge kind="iceberg" />}
                          {flags.hasImage && <Badge kind="image" />}
                          {flags.hasAudio && <Badge kind="son" />}
                          {flags.hasLink && <Badge kind="lien" />}
                          <span className="sr-only">Contient : {extras.join(', ')}</span>
                        </span>
                      )}
                    </span>
                    <span className="card__more" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M5 12h14m-6-6l6 6l-6 6" />
                      </svg>
                    </span>
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const BADGES = {
  iceberg: <path d="M12 3.5L7 11h10zM12 11v9m-5-9l-2.5 4.5L7 17l-1.5 3M17 11l2.5 4.5L17 17l1.5 3" />,
  image: <path d="M4 6.5h16v11H4zM4 15l4.2-4 3.3 3.2L15 10l5 5" />,
  son: <path d="M5 9.5h3l4-3v11l-4-3H5zM16 9a4 4 0 0 1 0 6" />,
  lien: (
    <>
      <path d="M10 13a4.4 4.4 0 0 0 6.6.4l2.6-2.6a4.4 4.4 0 0 0-6.2-6.2L11.5 6" />
      <path d="M14 11a4.4 4.4 0 0 0-6.6-.4l-2.6 2.6a4.4 4.4 0 0 0 6.2 6.2L12.5 18" />
    </>
  )
};

function Badge({ kind }) {
  return (
    <span className={`badge badge--${kind}`} aria-hidden="true">
      <svg viewBox="0 0 24 24">{BADGES[kind]}</svg>
    </span>
  );
}
