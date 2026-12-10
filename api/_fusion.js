'use strict';

/**
 * Fusion des publications faites en parallèle.
 *
 * Chaque brouillon du panel retient la version du site sur laquelle il a été
 * commencé : sa « base ». Au moment de publier, on ne garde du brouillon que
 * ce qui a changé depuis cette base, et on l'applique par-dessus la version
 * en ligne. Ce que d'autres ont publié entre-temps reste donc en place.
 *
 *   - Objets : fusionnés clé par clé.
 *   - Listes dont chaque élément porte un `id` (événements, paliers, entrées) :
 *     fusionnées élément par élément. Ajouts, suppressions, modifications et
 *     déplacements des uns et des autres sont conservés.
 *   - Autres listes (carrousel, médias et liens d'une entrée) et valeurs
 *     simples : remplacées d'un bloc.
 *   - Si deux personnes ont changé la même valeur, la dernière publication
 *     l'emporte, pour cette valeur seulement.
 *
 * Le fichier vit dans api/ avec un `_` devant : Vercel ne l'expose pas comme
 * une route, il sert seulement à api/publier.js.
 */

const crypto = require('crypto');

function estObjet(valeur) {
  return valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur);
}

/** Égalité de contenu, indifférente à l'ordre des clés. */
function egal(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((x, i) => egal(x, b[i]));
  }
  if (estObjet(a)) {
    if (!estObjet(b)) return false;
    const clesA = Object.keys(a).filter((k) => a[k] !== undefined);
    const clesB = Object.keys(b).filter((k) => b[k] !== undefined);
    return clesA.length === clesB.length && clesA.every((k) => egal(a[k], b[k]));
  }
  return false;
}

/** Une liste dont chaque élément a un `id` unique : on sait suivre ses éléments. */
function listeIdentifiee(liste) {
  if (!Array.isArray(liste)) return false;
  const vus = new Set();
  return liste.every((e) => {
    if (!estObjet(e) || typeof e.id !== 'string' || !e.id || vus.has(e.id)) return false;
    vus.add(e.id);
    return true;
  });
}

/**
 * `base` : la version de départ du brouillon. `mien` : le brouillon.
 * `actuel` : la version en ligne au moment de publier.
 */
function fusionner(base, mien, actuel) {
  if (egal(mien, base)) return actuel; // je n'ai rien changé ici
  if (egal(actuel, base) || egal(actuel, mien)) return mien; // personne d'autre non plus
  if (estObjet(mien) && estObjet(actuel)) {
    return fusionnerObjets(estObjet(base) ? base : {}, mien, actuel);
  }
  if (
    listeIdentifiee(mien) &&
    listeIdentifiee(actuel) &&
    (base === undefined || listeIdentifiee(base))
  ) {
    return fusionnerListes(base || [], mien, actuel);
  }
  return mien; // la même valeur a changé des deux côtés : la dernière publication gagne
}

function fusionnerObjets(base, mien, actuel) {
  const a = (objet, cle) => Object.prototype.hasOwnProperty.call(objet, cle);
  const cles = [...Object.keys(mien), ...Object.keys(actuel).filter((k) => !a(mien, k))];
  const resultat = {};
  cles.forEach((cle) => {
    const valeur = fusionner(
      a(base, cle) ? base[cle] : undefined,
      a(mien, cle) ? mien[cle] : undefined,
      a(actuel, cle) ? actuel[cle] : undefined
    );
    if (valeur !== undefined) resultat[cle] = valeur;
  });
  return resultat;
}

function fusionnerListes(base, mien, actuel) {
  const indexer = (liste) => new Map(liste.map((e) => [e.id, e]));
  const b = indexer(base);
  const c = indexer(actuel);

  // Deux personnes ont chacune créé un élément différent sous le même id
  // (deux « nouvel-evenement », par exemple) : on garde les deux, le mien renommé.
  const pris = new Set([...b.keys(), ...c.keys(), ...mien.map((e) => e.id)]);
  const miens = mien.map((e) => {
    if (b.has(e.id) || !c.has(e.id) || egal(e, c.get(e.id))) return e;
    let n = 2;
    let id = `${e.id}-${n}`;
    while (pris.has(id)) {
      n += 1;
      id = `${e.id}-${n}`;
    }
    pris.add(id);
    return { ...e, id };
  });
  const m = indexer(miens);

  const gardes = new Map();
  miens.forEach((e) => {
    if (c.has(e.id)) gardes.set(e.id, fusionner(b.get(e.id), e, c.get(e.id)));
    // Ajouté par moi, ou supprimé entre-temps par quelqu'un d'autre alors que je
    // l'avais modifié : on le garde. Supprimé ailleurs sans que j'y touche : non.
    else if (!b.has(e.id) || !egal(e, b.get(e.id))) gardes.set(e.id, e);
  });
  actuel.forEach((e) => {
    // Ajouté entre-temps par quelqu'un d'autre. (Présent dans ma base mais plus
    // dans mon brouillon : je l'ai supprimé, il part.)
    if (!m.has(e.id) && !b.has(e.id)) gardes.set(e.id, e);
  });

  // L'ordre : si j'ai déplacé des éléments, c'est le mien qui sert de trame ;
  // sinon celui de la version en ligne. Les ajouts de l'autre côté s'insèrent
  // juste après leur voisin d'origine.
  const idsMiens = miens.map((e) => e.id);
  const idsActuels = actuel.map((e) => e.id);
  const ordreBase = base.map((e) => e.id).filter((id) => m.has(id));
  const ordreMien = idsMiens.filter((id) => b.has(id));
  const jaiDeplace = !egal(ordreBase, ordreMien);

  const [trame, autre] = jaiDeplace ? [idsMiens, idsActuels] : [idsActuels, idsMiens];
  const ordre = placer(
    trame.filter((id) => gardes.has(id)),
    autre.filter((id) => gardes.has(id)),
    b
  );
  return ordre.map((id) => gardes.get(id));
}

/**
 * Insère dans `trame` les ids de `autre` qui y manquent : en fin de liste s'ils
 * y avaient été ajoutés (c'est ce que fait le bouton « + »), sinon juste après
 * leur voisin d'origine.
 */
function placer(trame, autre, base) {
  const resultat = [...trame];
  const dansTrame = new Set(trame);
  const venusDeAutre = new Set(autre);

  const suiviDUnConnu = [];
  let connuPlusLoin = false;
  for (let i = autre.length - 1; i >= 0; i -= 1) {
    suiviDUnConnu[i] = connuPlusLoin;
    if (dansTrame.has(autre[i])) connuPlusLoin = true;
  }

  let precedent = null;
  autre.forEach((id, i) => {
    if (resultat.includes(id)) {
      // déjà placé
    } else if (!suiviDUnConnu[i]) {
      resultat.push(id);
    } else {
      let position = precedent === null ? 0 : resultat.indexOf(precedent) + 1;
      // Passe les ajouts de la trame qui suivent le même voisin : le premier
      // arrivé reste devant.
      while (
        position < resultat.length &&
        !base.has(resultat[position]) &&
        !venusDeAutre.has(resultat[position])
      ) {
        position += 1;
      }
      resultat.splice(position, 0, id);
    }
    precedent = id;
  });
  return resultat;
}

function nouvelIdentifiant() {
  return `entree-${crypto.randomBytes(4).toString('hex')}`;
}

function identifierEntrees(items) {
  if (!Array.isArray(items)) return items;
  const vus = new Set();
  return items.map((entree) => {
    if (!estObjet(entree)) return entree;
    if (typeof entree.id === 'string' && entree.id && !vus.has(entree.id)) {
      vus.add(entree.id);
      return entree;
    }
    let id = nouvelIdentifiant();
    while (vus.has(id)) id = nouvelIdentifiant();
    vus.add(id);
    const { id: _ancien, ...reste } = entree;
    return { id, ...reste };
  });
}

function identifierPaliers(layers) {
  if (!Array.isArray(layers)) return layers;
  return layers.map((palier) =>
    estObjet(palier) && Array.isArray(palier.items)
      ? { ...palier, items: identifierEntrees(palier.items) }
      : palier
  );
}

/**
 * Donne un `id` aux entrées qui n'en ont pas (contenu importé, vieux
 * brouillon) : sans lui, on ne saurait pas les suivre d'une publication à
 * l'autre.
 */
function completerIdentifiants(contenu) {
  if (Array.isArray(contenu)) {
    return contenu.map((evenement) =>
      estObjet(evenement) ? { ...evenement, layers: identifierPaliers(evenement.layers) } : evenement
    );
  }
  if (estObjet(contenu)) return { ...contenu, layers: identifierPaliers(contenu.layers) };
  return contenu;
}

module.exports = { fusionner, egal, completerIdentifiants };
