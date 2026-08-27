import React from 'react';

/**
 * Instrument de bord : profondeur en direct + accès rapide à chaque palier.
 * Rail vertical sur desktop, bandeau compact en haut sur mobile.
 */
export default function DepthGauge({
  layers,
  depth,
  progress,
  activeIndex,
  originLabel = 'Surface'
}) {
  const active = activeIndex >= 0 ? layers[activeIndex] : null;

  const jump = (id) => {
    const el = document.getElementById(`palier-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <aside
      className="gauge"
      style={{ '--gauge-accent': active ? active.accent : '#7fe3ff' }}
    >
      <div className="gauge__readout">
        <span className="gauge__value">
          {depth > 0 ? `-${depth.toLocaleString('fr-FR')}` : '0'}
          <small>m</small>
        </span>
        <span className="gauge__label">{active ? active.title : originLabel}</span>
      </div>

      <div className="gauge__rail" style={{ '--p': progress }}>
        <span className="gauge__fill" />
        <ol className="gauge__stops">
          {layers.map((layer, index) => (
            <li key={layer.id}>
              <button
                type="button"
                className={`gauge__stop${index === activeIndex ? ' is-active' : ''}`}
                style={{ '--stop-accent': layer.accent }}
                onClick={() => jump(layer.id)}
                aria-current={index === activeIndex ? 'true' : undefined}
              >
                <span className="gauge__stop-dot" aria-hidden="true" />
                <span className="gauge__stop-name">{layer.title}</span>
                <span className="gauge__stop-depth">-{layer.depth.toLocaleString('fr-FR')} m</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
