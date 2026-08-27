import { useSyncExternalStore } from 'react';

/**
 * Fabrique un magasin de contenu éditable.
 *
 * Le site est statique : il n'y a pas de serveur pour enregistrer quoi que ce
 * soit. Le panel d'administration écrit donc dans le `localStorage` du
 * navigateur — ce qui reste **local à la machine qui édite**. Pour publier, on
 * exporte le JSON et on remplace le fichier correspondant dans le dépôt : le
 * déploiement se déclenche au prochain push.
 */
export default function creerMagasin(cle, parDefaut) {
  const abonnes = new Set();
  let courant = charger();

  function charger() {
    try {
      const brut = window.localStorage.getItem(cle);
      if (!brut) return parDefaut;

      // Après une publication et son redéploiement, le brouillon local est
      // devenu identique au contenu livré : il n'a plus lieu d'être.
      if (brut.trim() === JSON.stringify(parDefaut)) {
        window.localStorage.removeItem(cle);
        return parDefaut;
      }

      const parse = JSON.parse(brut);
      // Un contenu du bon genre, sinon on ignore : mieux vaut le site livré
      // qu'une page blanche à cause d'un stockage abîmé.
      if (Array.isArray(parDefaut) ? Array.isArray(parse) : parse && typeof parse === 'object') {
        return parse;
      }
      return parDefaut;
    } catch {
      return parDefaut;
    }
  }

  function estParDefaut(valeur) {
    return JSON.stringify(valeur) === JSON.stringify(parDefaut);
  }

  function diffuser() {
    abonnes.forEach((fn) => fn());
  }

  function get() {
    return courant;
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
      if (estParDefaut(valeur)) window.localStorage.removeItem(cle);
      else window.localStorage.setItem(cle, JSON.stringify(valeur));
    } catch (e) {
      erreur = e instanceof Error ? e.message : 'écriture impossible';
    }
    diffuser();
    return erreur;
  }

  /** Revient au contenu livré avec le site. */
  function reinitialiser() {
    courant = parDefaut;
    try {
      window.localStorage.removeItem(cle);
    } catch {
      /* rien à faire */
    }
    diffuser();
  }

  /** Vrai si des modifications locales attendent d'être publiées. */
  function aDesModificationsLocales() {
    return !estParDefaut(courant);
  }

  function useValeur() {
    return useSyncExternalStore(subscribe, get, () => parDefaut);
  }

  return { get, set, subscribe, reinitialiser, aDesModificationsLocales, useValeur };
}
