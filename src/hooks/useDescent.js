import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Traduit la position de scroll en profondeur (mètres) et en palier courant.
 *
 * On construit des « ancres » document -> profondeur (une par section), puis on
 * interpole linéairement entre elles. Comme les paliers ne sont pas espacés de
 * façon régulière (40 m puis 10 994 m), le compteur accélère naturellement au
 * fur et à mesure de la descente.
 */
export default function useDescent(layers, startDepth = 0) {
  const [state, setState] = useState({ depth: startDepth, progress: 0, activeIndex: -1 });
  const anchorsRef = useRef([]);
  const frameRef = useRef(0);

  const measure = useCallback(() => {
    // Tant que l'en-tête de la vue n'est pas dépassé, on n'a pas commencé à
    // descendre : la profondeur reste celle du point de départ.
    const origin = document.querySelector('[data-depth-origin]');
    const anchors = [
      { y: 0, depth: startDepth, index: -1 },
      { y: origin ? origin.offsetHeight : 0, depth: startDepth, index: -1 }
    ];

    layers.forEach((layer, index) => {
      const el = document.getElementById(`palier-${layer.id}`);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        anchors.push({ y: top + el.offsetHeight * 0.35, depth: layer.depth, index });
      }
    });

    const docHeight = document.documentElement.scrollHeight;
    const last = layers[layers.length - 1];
    if (last) {
      anchors.push({ y: docHeight, depth: last.depth, index: layers.length - 1 });
    }

    anchorsRef.current = anchors;
  }, [layers, startDepth]);

  const update = useCallback(() => {
    const anchors = anchorsRef.current;
    if (anchors.length < 2) return;

    const marker = window.scrollY + window.innerHeight * 0.5;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    let depth = anchors[anchors.length - 1].depth;
    let activeIndex = anchors[anchors.length - 1].index;

    for (let i = 0; i < anchors.length - 1; i += 1) {
      const a = anchors[i];
      const b = anchors[i + 1];
      if (marker <= b.y) {
        const span = Math.max(1, b.y - a.y);
        const t = Math.min(1, Math.max(0, (marker - a.y) / span));
        depth = a.depth + (b.depth - a.depth) * t;
        activeIndex = t > 0.5 ? b.index : a.index;
        break;
      }
    }

    setState((prev) => {
      const next = {
        depth: Math.round(depth),
        progress: Math.min(1, window.scrollY / maxScroll),
        activeIndex
      };
      if (
        prev.depth === next.depth &&
        prev.activeIndex === next.activeIndex &&
        Math.abs(prev.progress - next.progress) < 0.002
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let pending = false;
    let timer = 0;

    // rAF pour coller au rafraîchissement écran, doublé d'un timer : si l'onglet
    // ne peint pas (arriere-plan, throttling), la jauge ne reste pas figée.
    const run = () => {
      pending = false;
      window.cancelAnimationFrame(frameRef.current);
      window.clearTimeout(timer);
      update();
    };

    const onScroll = () => {
      if (pending) return;
      pending = true;
      frameRef.current = window.requestAnimationFrame(run);
      timer = window.setTimeout(run, 120);
    };

    const onResize = () => {
      measure();
      update();
    };

    measure();
    update();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    // Les images du site changent la hauteur du document une fois chargées.
    window.addEventListener('load', onResize);

    // Le contenu lui-même peut changer sans que la fenêtre bouge : panel
    // d'administration qu'on referme, plongée vers un événement, entrée
    // ajoutée. On remesure dès que la page change de taille.
    const surTaille =
      typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
    surTaille?.observe(document.body);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onResize);
      surTaille?.disconnect();
      window.cancelAnimationFrame(frameRef.current);
      window.clearTimeout(timer);
    };
  }, [measure, update]);

  return state;
}
