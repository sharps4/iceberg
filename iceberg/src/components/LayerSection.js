import React from 'react';

export default function LayerSection({ layer, onSelect }) {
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
          <figure className="hublot">
            <img src={layer.image} alt={`Portrait ${layer.title}`} loading="lazy" />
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
          {layer.items.map((item, index) => (
            <li
              key={`${layer.id}-${index}`}
              className="cards__cell"
              data-reveal
              style={{ '--i': index }}
            >
              <span className="cards__float" style={{ '--drift': `${(index % 5) * 0.7}s` }}>
                <button type="button" className="card" onClick={() => onSelect(item, layer)}>
                  <span className="card__index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="card__title">{item.title}</span>
                  <span className="card__more" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12h14m-6-6l6 6l-6 6" />
                    </svg>
                  </span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
