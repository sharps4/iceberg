import { useSyncExternalStore } from 'react';
import { evenementsParDefaut } from './evenements';

const CLE = 'iceberg:evenements';

/**
 * Source de vérité des icebergs d'événement.
 *
 * Le site est statique : il n'y a pas de serveur pour enregistrer quoi que ce
 * soit. Le panel d'administration écrit donc dans le `localStorage` du
 * navigateur — ce qui reste **local à la machine qui édite**. Pour publier, on
 * exporte le JSON et on remplace `src/data/evenements.json` dans le dépôt.
 */

let courant = charger();
const abonnes = new Set();

function charger() {
  try {
    const brut = window.localStorage.getItem(CLE);
    if (!brut) return evenementsParDefaut;
    const parse = JSON.parse(brut);
    return Array.isArray(parse) && parse.length >= 0 ? parse : evenementsParDefaut;
  } catch {
    // Stockage indisponible (navigation privée, quota, JSON corrompu) : on
    // retombe sur les données livrées plutôt que de casser la page.
    return evenementsParDefaut;
  }
}

function diffuser() {
  abonnes.forEach((fn) => fn());
}

function persister(liste) {
  try {
    if (estIdentiqueAuDefaut(liste)) {
      window.localStorage.removeItem(CLE);
    } else {
      window.localStorage.setItem(CLE, JSON.stringify(liste));
    }
    return null;
  } catch (erreur) {
    return erreur instanceof Error ? erreur.message : 'écriture impossible';
  }
}

function estIdentiqueAuDefaut(liste) {
  return JSON.stringify(liste) === JSON.stringify(evenementsParDefaut);
}

export function getEvenements() {
  return courant;
}

export function subscribe(fn) {
  abonnes.add(fn);
  return () => abonnes.delete(fn);
}

/** Remplace toute la liste. Renvoie un message d'erreur, ou null si tout va bien. */
export function setEvenements(liste) {
  courant = liste;
  const erreur = persister(liste);
  diffuser();
  return erreur;
}

/** Revient aux données livrées avec le site. */
export function reinitialiser() {
  courant = evenementsParDefaut;
  try {
    window.localStorage.removeItem(CLE);
  } catch {
    /* rien à faire */
  }
  diffuser();
}

/** Vrai si des modifications locales attendent d'être publiées. */
export function aDesModificationsLocales() {
  return !estIdentiqueAuDefaut(courant);
}

export function findEvenement(id) {
  return courant.find((evenement) => evenement.id === id) || null;
}

export function useEvenements() {
  return useSyncExternalStore(subscribe, getEvenements, () => evenementsParDefaut);
}
