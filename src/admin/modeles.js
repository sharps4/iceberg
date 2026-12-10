/** Gabarits et validation des icebergs d'événement. */

import { lirePrenom, aujourdhui } from './auteur';

export function slug(texte) {
  return (texte || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')  // accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/**
 * Identifiant d'une entrée : invisible sur le site, il permet de la suivre
 * d'une publication à l'autre quand plusieurs personnes éditent en parallèle.
 */
export function nouvelIdentifiantEntree() {
  const octets = new Uint8Array(4);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(octets);
  } else {
    octets.forEach((_, i) => {
      octets[i] = Math.floor(Math.random() * 256);
    });
  }
  return `entree-${[...octets].map((o) => o.toString(16).padStart(2, '0')).join('')}`;
}

/** Une entrée vierge, signée du prénom de qui l'ajoute et datée du jour. */
export function nouvelleEntree() {
  const entree = { id: nouvelIdentifiantEntree(), title: 'Nouvelle entrée', explanation: '' };
  const prenom = lirePrenom();
  if (prenom) entree.addedBy = prenom;
  entree.addedAt = aujourdhui();
  return entree;
}

export function nouveauPalier(rang = 0) {
  const profondeurs = [2000, 4000, 6000, 8000, 10000];
  return {
    id: `palier-${Date.now().toString(36)}-${rang}`,
    level: Math.min(7, rang + 1),
    depth: profondeurs[Math.min(rang, profondeurs.length - 1)],
    title: 'Nouveau palier',
    caption: '',
    accent: '#4ce0b3',
    from: '#062a45',
    to: '#010509',
    items: [nouvelleEntree()]
  };
}

export function nouvelEvenement(existants = []) {
  const base = 'nouvel-evenement';
  const pris = new Set(existants.map((e) => e.id));
  let id = base;
  for (let n = 2; pris.has(id); n += 1) {
    id = `${base}-${n}`;
  }

  return {
    id,
    title: 'Nouvel événement',
    date: '',
    caption: '',
    accent: '#4ce0b3',
    from: '#062a45',
    to: '#010509',
    layers: [nouveauPalier(0)]
  };
}

export function nouveauMedia(type) {
  return type === 'audio'
    ? { type: 'audio', src: '', title: '' }
    : { type: 'image', src: '', caption: '' };
}

export function nouveauLien() {
  return { label: '', url: '' };
}

/**
 * Fait se rejoindre les dégradés : le bas d'un palier devient le haut du
 * suivant, sinon la descente saute d'une couleur à l'autre.
 */
export function chainerDegrades(evenement) {
  const layers = evenement.layers.map((palier) => ({ ...palier }));
  layers.forEach((palier, i) => {
    if (i === 0) palier.from = evenement.from || palier.from;
    if (i > 0) palier.from = layers[i - 1].to;
  });
  if (layers.length > 0) {
    layers[layers.length - 1].to = evenement.to || layers[layers.length - 1].to;
  }
  return { ...evenement, layers };
}

/** Contrôles communs aux paliers, qu'ils soient du grand iceberg ou d'un événement. */
export function problemesPaliers(layers) {
  const liste = [];

  if (!layers?.length) {
    liste.push('Il faut au moins un palier.');
    return liste;
  }

  layers.forEach((palier, i) => {
    const rang = i + 1;
    if (!palier.id?.trim()) liste.push(`Palier ${rang} : l'identifiant est vide.`);
    if (!palier.title?.trim()) liste.push(`Palier ${rang} : le titre est vide.`);
    if (!palier.items?.length) liste.push(`Palier ${rang} : il faut au moins une entrée.`);
    if (!Number.isFinite(palier.depth)) liste.push(`Palier ${rang} : la profondeur est invalide.`);
    palier.items?.forEach((entree, j) => {
      if (!entree.title?.trim()) liste.push(`Palier ${rang}, entrée ${j + 1} : le titre est vide.`);
    });
  });

  const identifiants = layers.map((p) => p.id);
  if (new Set(identifiants).size !== identifiants.length)
    liste.push('Deux paliers portent le même identifiant.');

  return liste;
}

/** Renvoie la liste des problèmes bloquants pour un événement. */
export function problemes(evenement, tous) {
  const liste = [];
  const autres = tous.filter((e) => e !== evenement);

  if (!evenement.id) liste.push("L'identifiant est vide.");
  else if (!/^[a-z0-9-]+$/.test(evenement.id))
    liste.push("L'identifiant ne peut contenir que des minuscules, des chiffres et des tirets.");
  else if (autres.some((e) => e.id === evenement.id))
    liste.push(`L'identifiant « ${evenement.id} » est déjà pris par un autre événement.`);

  if (!evenement.title?.trim()) liste.push('Le titre est vide.');

  return liste.concat(problemesPaliers(evenement.layers));
}

/** Idem pour le grand iceberg. */
export function problemesIceberg(iceberg) {
  const liste = [];

  if (!iceberg?.surface?.title?.trim()) liste.push('Le titre de la surface est vide.');
  if (!iceberg?.surface?.images?.length)
    liste.push("Le carrousel du haut a besoin d'au moins une image.");

  iceberg?.surface?.images?.forEach((image, i) => {
    if (!image?.src?.trim()) liste.push(`Image ${i + 1} du carrousel : le fichier est vide.`);
  });

  return liste.concat(problemesPaliers(iceberg?.layers));
}

export function nouvelleImageSurface() {
  return { src: '', caption: '' };
}

/** Avertissements non bloquants : on peut publier, mais ça se verra. */
export function remarques(evenement) {
  const liste = [];
  const layers = evenement.layers || [];

  layers.forEach((palier, i) => {
    if (i > 0 && layers[i - 1].to !== palier.from) {
      liste.push(
        `Le dégradé saute entre le palier ${i} et le ${i + 1} — utilise « Chaîner les dégradés ».`
      );
    }
    if (i > 0 && palier.depth <= layers[i - 1].depth) {
      liste.push(`Le palier ${i + 1} n'est pas plus profond que le précédent.`);
    }
  });

  return liste;
}
