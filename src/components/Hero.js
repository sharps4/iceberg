import React from 'react';
import HeroCarousel from './HeroCarousel';
import De from './De';

export default function Hero({ surface, layerCount, itemCount, maxDepth, onDive, onHasard }) {
  // « Iceberg de La Manu » se dessine sur deux lignes : le premier mot en gros,
  // le reste en dessous, plus léger.
  const [titre, ...suite] = (surface.title || '').split(' ');
  const sousTitre = suite.join(' ');

  return (
    <header className="hero" id="surface" data-depth-origin>
      <div className="hero__sky" aria-hidden="true">
        <span className="hero__sun" />
      </div>

      <IcebergSilhouette />

      <div className="hero__inner">
        <p className="hero__eyebrow">
          <span className="hero__eyebrow-dot" />
          Profondeur&nbsp;0&nbsp;m — niveau de la mer
        </p>

        <h1 className="hero__title">
          <span className="hero__title-line">{titre}</span>
          {sousTitre && (
            <span className="hero__title-line hero__title-line--alt">{sousTitre}</span>
          )}
        </h1>

        <p className="hero__tagline">{surface.tagline}</p>

        <HeroCarousel images={surface.images} />

        <dl className="hero__stats">
          <div>
            <dt>Paliers</dt>
            <dd>{layerCount}</dd>
          </div>
          <div>
            <dt>Entrées</dt>
            <dd>{itemCount}</dd>
          </div>
          <div>
            <dt>Point le plus bas</dt>
            <dd>
              {maxDepth.toLocaleString('fr-FR')}
              <small>m</small>
            </dd>
          </div>
        </dl>

        <div className="hero__actions">
          <button type="button" className="hero__dive" onClick={onDive}>
            Commencer la descente
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v14m0 0l-6-6m6 6l6-6" />
            </svg>
          </button>

          {onHasard && (
            <button type="button" className="hero__hasard" onClick={onHasard}>
              <De />
              Une entrée au hasard
            </button>
          )}
        </div>
      </div>

      <Waterline />
    </header>
  );
}

function IcebergSilhouette() {
  return (
    <svg
      className="hero__berg"
      viewBox="0 0 600 900"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="bergTip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#bfe9f7" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="bergBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a8ddf0" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#0b3a5e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        className="hero__berg-body"
        fill="url(#bergBody)"
        d="M150 470 L96 610 L146 640 L110 780 L200 900 L430 900 L500 760 L462 650 L508 596 L440 470 Z"
      />
      <path fill="url(#bergTip)" d="M300 150 L196 470 L440 470 Z" />
      <path fill="#ffffff" fillOpacity="0.55" d="M300 150 L300 470 L196 470 Z" />
    </svg>
  );
}

function Waterline() {
  return (
    <div className="waterline" aria-hidden="true">
      <span className="waterline__wave waterline__wave--back" />
      <span className="waterline__wave waterline__wave--front" />
    </div>
  );
}
