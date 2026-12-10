import { useSyncExternalStore } from 'react';

/**
 * Fabrique un magasin de contenu éditable.
 *
 * Le site est statique : il n'y a pas de serveur pour enregistrer quoi que ce
 * soit. Le panel d'administration écrit donc dans le `localStorage` du
 * navigateur — ce qui reste **local à la machine qui édite**, jusqu'à ce qu'on
 * clique sur « Publier en ligne ».
 *
 * Avec le brouillon, on garde sa **base** : la version du site sur laquelle il
 * a été commencé. À la publication, le serveur compare les deux pour n'envoyer
 * en ligne que ce qui a vraiment été modifié, sans écraser ce que d'autres ont
 * publié entre-temps (voir api/_fusion.js).
 */

function egal(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export default function creerMagasin(cle, parDefaut) {
  const cleBase = `${cle}:base`;
  const abonnes = new Set();

  function bonGenre(valeur) {
    return Array.isArray(parDefaut)
      ? Array.isArray(valeur)
      : Boolean(valeur) && typeof valeur === 'object' && !Array.isArray(valeur);
  }

  function oublier() {
    try {
      window.localStorage.removeItem(cle);
      window.localStorage.removeItem(cleBase);
    } catch {
      /* rien à faire */
    }
  }

  function lire(nom) {
    const brut = window.localStorage.getItem(nom);
    if (!brut) return undefined;
    const parse = JSON.parse(brut);
    return bonGenre(parse) ? parse : undefined;
  }

  function charger() {
    try {
      const brouillon = lire(cle);
      if (brouillon === undefined) {
        oublier();
        return { courant: parDefaut, base: parDefaut };
      }

      // Un brouillon d'avant cette version n'a pas de base : on suppose qu'il
      // part de la version livrée.
      const base = lire(cleBase) ?? parDefaut;

      // Plus rien de modifié par rapport à sa base (ou au site livré) : le
      // brouillon n'a plus lieu d'être — c'est le cas après une publication.
      if (egal(brouillon, base) || egal(brouillon, parDefaut)) {
        oublier();
        return { courant: parDefaut, base: parDefaut };
      }
      return { courant: brouillon, base };
    } catch {
      // Stockage abîmé : mieux vaut le site livré qu'une page blanche.
      return { courant: parDefaut, base: parDefaut };
    }
  }

  let { courant, base } = charger();

  function diffuser() {
    abonnes.forEach((fn) => fn());
  }

  function get() {
    return courant;
  }

  function getBase() {
    return base;
  }

  function subscribe(fn) {
    abonnes.add(fn);
    return () => abonnes.delete(fn);
  }

  /** Remplace le contenu. Renvoie un message d'erreur, ou null si tout va bien. */
  function set(valeur) {
    courant = valeur;
    let erreur = null;
    try {
      if (egal(valeur, base)) {
        oublier();
      } else {
        window.localStorage.setItem(cle, JSON.stringify(valeur));
        window.localStorage.setItem(cleBase, JSON.stringify(base));
      }
    } catch (e) {
      erreur = e instanceof Error ? e.message : 'écriture impossible';
    }
    diffuser();
    return erreur;
  }

  /** Revient au contenu livré avec le site. */
  function reinitialiser() {
    courant = parDefaut;
    base = parDefaut;
    oublier();
    diffuser();
  }

  /**
   * Après une publication réussie : on affiche la version en ligne (avec ce
   * que d'autres ont pu publier entre-temps) et le brouillon disparaît.
   */
  function apresPublication(publie) {
    if (!bonGenre(publie)) return;
    courant = publie;
    base = publie;
    oublier();
    diffuser();
  }

  /** Vrai si des modifications locales attendent d'être publiées. */
  function aDesModificationsLocales() {
    return !egal(courant, base);
  }

  function useValeur() {
    return useSyncExternalStore(subscribe, get, () => parDefaut);
  }

  return {
    get,
    getBase,
    set,
    subscribe,
    reinitialiser,
    apresPublication,
    aDesModificationsLocales,
    useValeur
  };
}
