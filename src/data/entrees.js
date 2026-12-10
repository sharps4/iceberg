/**
 * Retrouver les entrées du site, où qu'elles soient : dans le grand iceberg ou
 * dans un iceberg d'événement. Sert aux liens directs (`#entree-…`), au tirage
 * au hasard et aux nouveautés.
 */

/** Toutes les entrées, dans l'ordre de la descente, avec leur palier. */
export function listerEntrees(iceberg, evenements) {
  const liste = [];
  (iceberg?.layers || []).forEach((layer) => {
    (layer.items || []).forEach((item) => liste.push({ item, layer, evenement: null }));
  });
  (evenements || []).forEach((evenement) => {
    (evenement.layers || []).forEach((layer) => {
      (layer.items || []).forEach((item) =>
        liste.push({ item, layer, evenement: evenement.id })
      );
    });
  });
  return liste;
}

export function trouverEntree(id, iceberg, evenements) {
  if (!id) return null;
  return listerEntrees(iceberg, evenements).find((e) => e.item.id === id) || null;
}

/** `#entree-1a2b3c4d` → `entree-1a2b3c4d`. Toute autre ancre → null. */
export function idDepuisAncre(ancre) {
  const trouve = /^#(entree-[0-9a-z-]+)$/i.exec(ancre || '');
  return trouve ? trouve[1] : null;
}

/** L'adresse à partager pour ouvrir directement une entrée. */
export function lienVersEntree(id) {
  const { origin, pathname, search } = window.location;
  return `${origin}${pathname}${search}#${id}`;
}

/** Une entrée tirée au hasard, différente de `sauf` si possible. */
export function entreeAuHasard(iceberg, evenements, sauf = null, aleatoire = Math.random) {
  const candidates = listerEntrees(iceberg, evenements).filter((e) => e.item.id);
  const autres = candidates.filter((e) => e.item.id !== sauf);
  const pool = autres.length ? autres : candidates;
  if (!pool.length) return null;
  return pool[Math.floor(aleatoire() * pool.length)];
}
