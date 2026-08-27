import { useCallback, useEffect, useRef, useState } from 'react';
import { findEvenement } from '../data/evenementsStore';

/** Durée d'une demi-transition, en ms. Doit rester alignée sur App.css. */
export const DIVE_MS = 760;

function halfDuration() {
  const reduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return reduced ? 0 : DIVE_MS;
}

/** Saut de défilement sans animation, même si `scroll-behavior: smooth`. */
function jumpTo(y) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, y);
  root.style.scrollBehavior = previous;
}

/**
 * Pilote la plongée vers un iceberg d'événement et le retour.
 *
 * La transition se joue en deux temps de `DIVE_MS` :
 *   1. la vue courante s'éloigne (on traverse l'eau),
 *   2. la nouvelle vue émerge du noir.
 * Le basculement se fait entre les deux, écran couvert.
 */
export default function useDive() {
  const [view, setView] = useState(null); // id de l'événement, ou null
  const [phase, setPhase] = useState('idle'); // idle | in | out
  const [target, setTarget] = useState(null); // événement concerné par la transition
  const scrollMemo = useRef(0);
  const timers = useRef([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const schedule = useCallback((fn, ms) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const settle = useCallback(() => {
    setPhase('idle');
    setTarget(null);
    // Les paliers viennent d'être mesurés au milieu d'une transformation :
    // on redemande une mesure maintenant que tout est immobile.
    window.dispatchEvent(new Event('resize'));
  }, []);

  const dive = useCallback(
    (id) => {
      const evenement = findEvenement(id);
      if (!evenement || phase !== 'idle' || view === id) return;

      clearTimers();
      scrollMemo.current = window.scrollY;
      setTarget(evenement);
      setPhase('in');

      const half = halfDuration();
      schedule(() => {
        setView(id);
        jumpTo(0);
      }, half);
      schedule(settle, half * 2);
    },
    [phase, view, clearTimers, schedule, settle]
  );

  const back = useCallback(() => {
    if (!view || phase !== 'idle') return;

    clearTimers();
    setTarget(findEvenement(view));
    setPhase('out');

    const half = halfDuration();
    schedule(() => {
      setView(null);
      jumpTo(scrollMemo.current);
    }, half);
    schedule(settle, half * 2);
  }, [view, phase, clearTimers, schedule, settle]);

  // Échap remonte vers l'iceberg principal.
  useEffect(() => {
    if (!view) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !document.querySelector('.modal')) back();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [view, back]);

  // Pendant la transition, la vue affichée n'est pas encore celle qui arrive :
  // c'est ce décalage qui dit si l'étage part au loin ou en revient.
  const leaving =
    phase !== 'idle' && ((phase === 'in' && view === null) || (phase === 'out' && view !== null));

  return {
    view,
    phase,
    target,
    leaving,
    stageClass: phase === 'idle' ? '' : `is-${leaving ? 'leaving' : 'entering'}-${phase}`,
    dive,
    back
  };
}
