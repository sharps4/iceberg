import { useEffect } from 'react';

/**
 * Révèle les éléments marqués `data-reveal` quand ils entrent dans le viewport.
 * Un seul observer pour toute la page : moins coûteux qu'un observer par carte.
 */
export default function useReveal(deps = []) {
  useEffect(() => {
    const targets = document.querySelectorAll('[data-reveal]:not(.is-revealed)');

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
