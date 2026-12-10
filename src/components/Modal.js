import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import RichText from './RichText';
import AudioPlayer from './AudioPlayer';
import Lightbox from './Lightbox';
import MiniBerg from './MiniBerg';
import De from './De';
import { assetUrl } from '../utils/media';
import { findEvenement } from '../data/evenementsStore';
import { lienVersEntree } from '../data/entrees';
import { dateLisible } from '../utils/dates';

const DOUX = 'cubic-bezier(0.2, 0.8, 0.25, 1)';

function mouvementReduit() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** La carte d'une entrée, si elle est à l'écran. */
function carteVisible(id) {
  if (!id) return null;
  const carte = document.querySelector(`.card[data-entree="${id}"]`);
  if (!carte) return null;
  const r = carte.getBoundingClientRect();
  const dedans =
    r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  return dedans ? carte : null;
}

const cadre = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });

/**
 * Le « fantôme » : un cadre vide qui voyage entre la carte et la fiche. Vide,
 * il peut changer de taille sans déformer de texte.
 */
function creerFantome(accent) {
  const el = document.createElement('div');
  el.className = 'modal-fantome';
  el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--accent', accent);
  document.body.appendChild(el);
  return el;
}

/** Sur téléphone, on ouvre le menu de partage ; ailleurs, on copie le lien. */
function partageNatif() {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

export default function Modal({ entry, onClose, onDive, onHasard }) {
  const closeRef = useRef(null);
  const previouslyFocused = useRef(null);
  const voileRef = useRef(null);
  const panneauRef = useRef(null);
  const precedente = useRef(null);
  const fantome = useRef(null);
  const enFermeture = useRef(false);
  const [zoomed, setZoomed] = useState(null);
  const [copie, setCopie] = useState(false);

  const effacerFantome = useCallback(() => {
    fantome.current?.remove();
    fantome.current = null;
  }, []);

  useEffect(() => effacerFantome, [effacerFantome]);

  // Ouverture : la carte cliquée grandit jusqu'à devenir la fiche. Elle reste
  // cachée tant que la fiche est ouverte : c'est elle qu'on a « soulevée ».
  useLayoutEffect(() => {
    const avant = precedente.current;
    precedente.current = entry;
    if (!entry) {
      effacerFantome();
      return undefined;
    }
    enFermeture.current = false;

    const carte = document.querySelector(`.card[data-entree="${entry.item.id}"]`);
    carte?.classList.add('card--ouverte');

    const panneau = panneauRef.current;
    const anime = panneau && typeof panneau.animate === 'function' && !mouvementReduit();
    const depuis = anime && !avant && carteVisible(entry.item.id);

    if (anime && avant) {
      // Une autre fiche dans la fiche déjà ouverte (hasard, recherche) : relève.
      effacerFantome();
      panneau.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 300, easing: DOUX }
      );
    } else if (depuis) {
      // L'entrée CSS par défaut est coupée avant de mesurer : elle décale la
      // fiche de quelques pixels, et le cadre viserait à côté.
      panneau.style.animation = 'none';
      const depart = depuis.getBoundingClientRect();
      const arrivee = panneau.getBoundingClientRect();

      const el = creerFantome(entry.layer.accent);
      fantome.current = el;
      el.animate(
        [
          { ...cadre(depart), borderRadius: '16px', opacity: 0.35 },
          { ...cadre(arrivee), borderRadius: '22px', opacity: 1 }
        ],
        { duration: 460, easing: DOUX, fill: 'forwards' }
      )
        .finished.then(
          () => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).finished
        )
        .then(() => {
          if (fantome.current === el) effacerFantome();
        })
        .catch(() => {});

      // Le contenu apparaît quand le cadre arrive.
      panneau.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 240,
        delay: 400,
        easing: 'ease-out',
        fill: 'backwards'
      });
    }

    return () => carte?.classList.remove('card--ouverte');
  }, [entry, effacerFantome]);

  // Fermeture : le chemin inverse, la fiche redevient sa carte.
  const fermer = useCallback(() => {
    const panneau = panneauRef.current;
    const voile = voileRef.current;
    if (enFermeture.current) return;
    if (!entry || !panneau || !voile || typeof panneau.animate !== 'function' || mouvementReduit()) {
      onClose();
      return;
    }
    enFermeture.current = true;
    effacerFantome();

    const carte = carteVisible(entry.item.id);
    const fins = [];
    voile.style.pointerEvents = 'none';
    fins.push(
      voile.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 320,
        delay: 90,
        easing: 'ease',
        fill: 'forwards'
      }).finished
    );
    fins.push(
      panneau.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: carte ? 'none' : 'translateY(16px) scale(0.98)' }
        ],
        { duration: carte ? 150 : 240, easing: 'ease-in', fill: 'forwards' }
      ).finished
    );

    if (carte) {
      const depart = panneau.getBoundingClientRect();
      const arrivee = carte.getBoundingClientRect();
      const el = creerFantome(entry.layer.accent);
      fantome.current = el;
      fins.push(
        el.animate(
          [
            { ...cadre(depart), borderRadius: '22px', opacity: 0, offset: 0 },
            { ...cadre(depart), borderRadius: '22px', opacity: 1, offset: 0.2 },
            { ...cadre(arrivee), borderRadius: '16px', opacity: 0.2, offset: 1 }
          ],
          { duration: 480, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
        ).finished
      );
    }

    // Onglet en arrière-plan, animation interrompue : la fiche se ferme quand
    // même, au plus tard après 700 ms.
    let fini = false;
    const finir = () => {
      if (fini) return;
      fini = true;
      onClose();
    };
    Promise.all(fins).catch(() => {}).then(finir);
    window.setTimeout(finir, 700);
  }, [entry, onClose, effacerFantome]);

  useEffect(() => {
    if (!entry) return undefined;

    previouslyFocused.current = document.activeElement;
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      // La visionneuse plein écran gère sa propre touche Échap.
      if (event.key === 'Escape') fermer();
    };

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused.current?.focus?.();
    };
  }, [entry, fermer]);

  // Une nouvelle entrée referme la visionneuse restée ouverte.
  useEffect(() => {
    setZoomed(null);
    setCopie(false);
  }, [entry]);

  const closeZoom = useCallback(() => setZoomed(null), []);

  if (!entry) return null;

  const { item, layer } = entry;
  const ajoutLe = dateLisible(item.addedAt);
  const natif = partageNatif();

  const partager = async () => {
    const url = lienVersEntree(item.id);
    if (natif) {
      try {
        await navigator.share({ title: item.title, url });
        return;
      } catch (erreur) {
        if (erreur?.name === 'AbortError') return; // partage annulé
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
    } catch {
      window.prompt('Copie ce lien :', url);
    }
  };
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
      onClick={fermer}
      ref={voileRef}
      style={{ '--accent': layer.accent }}
    >
      <div
        className="modal__panel"
        ref={panneauRef}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="modal__close"
          onClick={fermer}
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

        {(item.addedBy || ajoutLe) && (
          <p className="modal__auteur">
            Ajouté
            {item.addedBy && (
              <>
                {' par '}
                <strong>{item.addedBy}</strong>
              </>
            )}
            {ajoutLe && ` le ${ajoutLe}`}
          </p>
        )}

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

        {(item.id || onHasard) && (
          <div className="modal__actions">
            {item.id && (
              <button type="button" className="modal__action" onClick={partager}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {copie ? (
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  ) : (
                    <>
                      <path d="M10 13a4.4 4.4 0 0 0 6.6.4l2.6-2.6a4.4 4.4 0 0 0-6.2-6.2L11.5 6" />
                      <path d="M14 11a4.4 4.4 0 0 0-6.6-.4l-2.6 2.6a4.4 4.4 0 0 0 6.2 6.2L12.5 18" />
                    </>
                  )}
                </svg>
                {copie ? 'Lien copié !' : natif ? 'Partager' : 'Copier le lien'}
              </button>
            )}
            {onHasard && (
              <button type="button" className="modal__action" onClick={onHasard}>
                <De />
                Une autre au hasard
              </button>
            )}
          </div>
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
