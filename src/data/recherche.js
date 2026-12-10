/**
 * Recherche dans toutes les entrées : titres d'abord, puis descriptions,
 * auteurs et liens. Sans accents ni majuscules : « cle » trouve « Clémentine ».
 */
import { listerEntrees } from './entrees';

export function normaliser(texte) {
  return String(texte || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function motsDe(requete) {
  return normaliser(requete).split(/\s+/).filter(Boolean);
}

function ouVit(entree, evenements) {
  if (!entree.evenement) return entree.layer.title;
  const evenement = (evenements || []).find((e) => e.id === entree.evenement);
  return `${evenement?.title || entree.evenement} › ${entree.layer.title}`;
}

/**
 * Les entrées qui contiennent tous les mots de la requête, les plus
 * pertinentes d'abord : mot en début de titre, puis ailleurs dans le titre,
 * puis seulement dans le reste. À égalité, l'ordre de la descente.
 */
export function rechercher(requete, iceberg, evenements, limite = 40) {
  const mots = motsDe(requete);
  if (!mots.length) return [];

  const resultats = [];
  listerEntrees(iceberg, evenements).forEach((entree) => {
    const { item } = entree;
    if (!item.id) return;
    const titre = normaliser(item.title);
    const reste = normaliser(
      [item.explanation, item.addedBy, ...(Array.isArray(item.links) ? item.links.map((l) => l.label) : [])].join(' ')
    );

    let score = 0;
    for (const mot of mots) {
      if (titre.startsWith(mot) || titre.includes(` ${mot}`)) score += 3;
      else if (titre.includes(mot)) score += 2;
      else if (reste.includes(mot)) score += 1;
      else return;
    }
    resultats.push({ ...entree, score, ou: ouVit(entree, evenements) });
  });

  // sort est stable : à score égal, l'ordre de la descente est gardé.
  return resultats.sort((a, b) => b.score - a.score).slice(0, limite);
}

/** Les derniers ajouts datés, du plus récent au plus ancien. */
export function derniersAjouts(iceberg, evenements, nombre = 6) {
  return listerEntrees(iceberg, evenements)
    .filter((e) => e.item.id && /^\d{4}-\d{2}-\d{2}$/.test(e.item.addedAt || ''))
    .map((e) => ({ ...e, ou: ouVit(e, evenements) }))
    .sort((a, b) => b.item.addedAt.localeCompare(a.item.addedAt))
    .slice(0, nombre);
}

/**
 * Découpe un titre pour surligner les mots cherchés :
 * [{ texte, trouve }]. Insensible aux accents, comme la recherche.
 */
export function decouper(titre, requete) {
  const original = String(titre || '');
  const mots = motsDe(requete);
  if (!mots.length || !original) return [{ texte: original, trouve: false }];

  // Version sans accents, avec pour chaque caractère sa position d'origine.
  let plat = '';
  const origine = [];
  for (let i = 0; i < original.length; i += 1) {
    for (const c of normaliser(original[i])) {
      plat += c;
      origine.push(i);
    }
  }

  const marque = new Array(original.length).fill(false);
  mots.forEach((mot) => {
    let depuis = plat.indexOf(mot);
    while (depuis !== -1) {
      for (let k = depuis; k < depuis + mot.length; k += 1) marque[origine[k]] = true;
      depuis = plat.indexOf(mot, depuis + mot.length);
    }
  });

  const morceaux = [];
  for (let i = 0; i < original.length; i += 1) {
    const dernier = morceaux[morceaux.length - 1];
    if (dernier && dernier.trouve === marque[i]) dernier.texte += original[i];
    else morceaux.push({ texte: original[i], trouve: marque[i] });
  }
  return morceaux;
}
