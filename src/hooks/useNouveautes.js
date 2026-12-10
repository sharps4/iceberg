import { useEffect, useState } from 'react';
import { listerEntrees } from '../data/entrees';

export const CLE_DEJA_VU = 'iceberg:deja-vu';

/**
 * Ce qui est apparu depuis la dernière visite de ce navigateur.
 *
 * On garde dans le `localStorage` la liste des entrées et des événements
 * présents à la visite précédente : tout ce qui n'y figure pas est nouveau. À la
 * toute première visite, rien n'est marqué — sinon tout le serait.
 */
export function calculerNouveautes(iceberg, evenements, memoire) {
  const entrees = listerEntrees(iceberg, evenements).filter((e) => e.item.id);
  const idsEvenements = (evenements || []).map((e) => e.id);

  const premiereVisite = !memoire || !Array.isArray(memoire.entrees);
  const entreesVues = new Set(premiereVisite ? [] : memoire.entrees);
  const evenementsVus = new Set(premiereVisite ? [] : memoire.evenements || []);

  const nouvelles = premiereVisite ? [] : entrees.filter((e) => !entreesVues.has(e.item.id));
  const nouveauxEvenements = premiereVisite
    ? []
    : idsEvenements.filter((id) => !evenementsVus.has(id));

  const parEvenement = {};
  nouvelles.forEach((e) => {
    if (e.evenement) parEvenement[e.evenement] = (parEvenement[e.evenement] || 0) + 1;
  });

  return {
    ordre: nouvelles.map((e) => e.item.id),
    entrees: new Set(nouvelles.map((e) => e.item.id)),
    evenements: new Set(nouveauxEvenements),
    parEvenement,
    memoire: { entrees: entrees.map((e) => e.item.id), evenements: idsEvenements }
  };
}

/** Calculé une fois à l'arrivée sur le site ; la visite suivante repartira de là. */
export default function useNouveautes(iceberg, evenements) {
  // Lecture seule ici : React peut appeler cet initialiseur deux fois
  // (StrictMode), la seconde ne doit pas lire ce que la première a écrit.
  const [nouveautes] = useState(() => {
    let memoire = null;
    try {
      memoire = JSON.parse(window.localStorage.getItem(CLE_DEJA_VU));
    } catch {
      memoire = null;
    }
    return calculerNouveautes(iceberg, evenements, memoire);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CLE_DEJA_VU, JSON.stringify(nouveautes.memoire));
    } catch {
      /* Navigation privée : pas de nouveautés, tant pis. */
    }
  }, [nouveautes]);

  return nouveautes;
}
