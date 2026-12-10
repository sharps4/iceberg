import React, { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../utils/media';

const INTERVALLE = 4200;

/** Accepte aussi bien `monImage` que `{ src, caption }`. */
function normaliser(images) {
  return (Array.isArray(images) ? images : [images])
    .filter((image) => (typeof image === 'string' ? image : image?.src))
    .map((image, index) => {
      const brut = typeof image === 'string' ? { src: image } : image;
      return {
        src: assetUrl(brut.src),
        caption: brut.caption || `pièce à conviction n°${index + 1}`
      };
    });
}

/**
 * Le polaroïd de la surface. Défile tout seul, sans commande : les vues sont
 * empilées et on ne fait varier que l'opacité.
 */
export default function HeroCarousel({ images, interval = INTERVALLE }) {
  const vues = useMemo(() => normaliser(images), [images]);
  const [index, setIndex] = useState(0);
  const [formats, setFormats] = useState({});

  useEffect(() => {
    if (vues.length < 2) return undefined;

    let timer = 0;
    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };
    const start = () => {
      stop();
      timer = window.setInterval(() => {
        setIndex((courant) => (courant + 1) % vues.length);
      }, interval);
    };

    // Inutile de faire tourner le carrousel dans un onglet en arrière-plan.
    const onVisibilite = () => (document.hidden ? stop() : start());

    start();
    document.addEventListener('visibilitychange', onVisibilite);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibilite);
    };
  }, [vues.length, interval]);

  if (vues.length === 0) return null;

  const courant = Math.min(index, vues.length - 1);
  const active = vues[courant];

  // Le cadre suit le format de l'image : hauteur fixe, largeur proportionnelle.
  // 1.5 en attendant que l'image soit chargée, pour éviter un cadre qui saute.
  const ratio = formats[courant] || 1.5;

  const mesurer = (i) => (event) => {
    const { naturalWidth: l, naturalHeight: h } = event.currentTarget;
    if (!l || !h) return;
    setFormats((prec) => (prec[i] ? prec : { ...prec, [i]: l / h }));
  };

  return (
    <figure className="hero__polaroid" style={{ '--ratio': ratio }}>
      <div className="carousel">
        {vues.map((vue, i) => (
          <img
            key={`${vue.src}-${i}`}
            src={vue.src}
            alt=""
            className={i === index ? 'is-active' : undefined}
            loading={i === 0 ? 'eager' : 'lazy'}
            draggable="false"
            onLoad={mesurer(i)}
          />
        ))}
      </div>

      <figcaption>
        <span className="carousel__caption" key={index}>
          {active.caption}
        </span>

        {vues.length > 1 && (
          <span className="carousel__dots" aria-hidden="true">
            {vues.map((vue, i) => (
              <span key={`${vue.src}-point-${i}`} className={i === index ? 'is-active' : undefined} />
            ))}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
