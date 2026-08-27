import { useEffect } from 'react';

/**
 * Révèle les éléments marqués `data-reveal` quand ils entrent dans le viewport.
 *
 * Un seul observer pour toute la page, doublé d'un MutationObserver : tout
 * élément ajouté plus tard (une entrée créée depuis le panel, un iceberg
 * d'événement, le site qui revient après la fermeture du panel) est pris en
 * charge sans que l'appelant ait à déclarer quoi que ce soit.
 */
export default function useReveal() {
  useEffect(() => {
    const aReveler = (racine) =>
      racine.querySelectorAll ? racine.querySelectorAll('[data-reveal]:not(.is-revealed)') : [];

    if (!('IntersectionObserver' in window)) {
      aReveler(document).forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const vue = new IntersectionObserver(
      (entrees) => {
        entrees.forEach((entree) => {
          if (entree.isIntersecting) {
            entree.target.classList.add('is-revealed');
            vue.unobserve(entree.target);
          }
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 }
    );

    const surveiller = (racine) => {
      if (racine.nodeType !== 1) return;
      if (racine.matches?.('[data-reveal]') && !racine.classList.contains('is-revealed')) {
        vue.observe(racine);
      }
      aReveler(racine).forEach((el) => vue.observe(el));
    };

    surveiller(document.body);

    const ajouts = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach(surveiller));
    });
    ajouts.observe(document.body, { childList: true, subtree: true });

    return () => {
      vue.disconnect();
      ajouts.disconnect();
    };
  }, []);
}
