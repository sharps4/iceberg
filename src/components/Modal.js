import React, { useCallback, useEffect, useRef, useState } from 'react';
import RichText from './RichText';
import AudioPlayer from './AudioPlayer';
import Lightbox from './Lightbox';
import MiniBerg from './MiniBerg';
import { assetUrl } from '../utils/media';
import { findEvenement } from '../data/evenementsStore';

export default function Modal({ entry, onClose, onDive }) {
  const closeRef = useRef(null);
  const previouslyFocused = useRef(null);
  const [zoomed, setZoomed] = useState(null);

  useEffect(() => {
    if (!entry) return undefined;

    previouslyFocused.current = document.activeElement;
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      // La visionneuse plein écran gère sa propre touche Échap.
      if (event.key === 'Escape') onClose();
    };

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused.current?.focus?.();
    };
  }, [entry, onClose]);

  // Une nouvelle entrée referme la visionneuse restée ouverte.
  useEffect(() => setZoomed(null), [entry]);

  const closeZoom = useCallback(() => setZoomed(null), []);

  if (!entry) return null;

  const { item, layer } = entry;
  const media = Array.isArray(item.media) ? item.media : [];
  const images = media.filter((m) => m.type === 'image');
  const sounds = media.filter((m) => m.type === 'audio');
  const links = Array.isArray(item.links) ? item.links : [];
  const evenement = item.event ? findEvenement(item.event) : null;

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titre"
      onClick={onClose}
      style={{ '--accent': layer.accent }}
    >
      <div className="modal__panel" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="modal__close"
          onClick={onClose}
          ref={closeRef}
          aria-label="Fermer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <p className="modal__breadcrumb">
          <span className="modal__badge">{layer.title}</span>
          <span className="modal__depth">-{layer.depth.toLocaleString('fr-FR')} m</span>
        </p>

        <h3 className="modal__title" id="modal-titre">
          {item.title}
        </h3>

        <RichText text={item.explanation} className="modal__text" />

        {evenement && onDive && (
          <button
            type="button"
            className="plongee"
            aria-label={`Plonger vers l'iceberg ${evenement.title}`}
            style={{ '--accent': evenement.accent }}
            onClick={() => onDive(evenement.id)}
          >
            <span className="plongee__berg">
              <MiniBerg accent={evenement.accent} />
            </span>
            <span className="plongee__body">
              <span className="plongee__label">Cet événement a son propre iceberg</span>
              <span className="plongee__name">{evenement.title}</span>
              <span className="plongee__meta">
                {evenement.layers.length} paliers · départ à -
                {evenement.layers[0].depth.toLocaleString('fr-FR')} m
              </span>
            </span>
            <span className="plongee__go" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 4v14m0 0l-6-6m6 6l6-6" />
              </svg>
            </span>
          </button>
        )}

        {images.length > 0 && (
          <div className={`preuves preuves--${Math.min(images.length, 2)}`}>
            {images.map((image, index) => {
              const src = assetUrl(image.src);
              return (
                <button
                  type="button"
                  key={`${src}-${index}`}
                  className="preuve"
                  onClick={() => setZoomed({ ...image, src })}
                  aria-label={`Agrandir : ${image.caption || image.alt || 'image'}`}
                >
                  <img src={src} alt={image.alt || image.caption || ''} loading="lazy" />
                  <span className="preuve__zoom" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="6.5" />
                      <path d="M15.8 15.8L21 21M11 8.6v4.8M8.6 11h4.8" />
                    </svg>
                  </span>
                  {image.caption && <span className="preuve__caption">{image.caption}</span>}
                </button>
              );
            })}
          </div>
        )}

        {sounds.length > 0 && (
          <div className="sounds">
            {sounds.map((sound, index) => (
              <AudioPlayer key={`${sound.src}-${index}`} src={sound.src} title={sound.title} />
            ))}
          </div>
        )}

        {links.length > 0 && (
          <ul className="liens">
            {links.map((link, index) => (
              <li key={`${link.url}-${index}`}>
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="lien lien--chip">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
                    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
                  </svg>
                  {link.label || link.url}
                </a>
              </li>
            ))}
          </ul>
        )}

        <div className="modal__footer">
          {layer.image && (
            <img src={assetUrl(layer.image)} alt="" className="modal__thumb" />
          )}
          <span>Archives de La Manu</span>
        </div>
      </div>

      <Lightbox image={zoomed} onClose={closeZoom} />
    </div>
  );
}
