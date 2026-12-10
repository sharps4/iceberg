/**
 * Signature des entrées (« Ajouté par Léo le 10 décembre 2026 »).
 *
 * Elle se fait ici, sur le serveur, au moment de publier : un onglet du panel
 * ouvert avant une mise à jour du site garde son ancien code, mais publie
 * toujours par ce serveur, qui est à jour.
 */

/** La date du jour à Paris, « 2026-12-10 » : le serveur, lui, tourne en UTC. */
function aujourdhuiAParis(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

/** Les paliers d'un fichier de contenu : grand iceberg (objet) ou événements (liste). */
function paliersDe(contenu) {
  if (Array.isArray(contenu)) return contenu.flatMap((e) => (Array.isArray(e?.layers) ? e.layers : []));
  return Array.isArray(contenu?.layers) ? contenu.layers : [];
}

/** Forme comparable d'une valeur, sans tenir compte de l'ordre des clés. */
function canonique(valeur) {
  if (Array.isArray(valeur)) return `[${valeur.map(canonique).join(',')}]`;
  if (valeur && typeof valeur === 'object') {
    return `{${Object.keys(valeur)
      .filter((cle) => valeur[cle] !== undefined)
      .sort()
      .map((cle) => `${JSON.stringify(cle)}:${canonique(valeur[cle])}`)
      .join(',')}}`;
  }
  return JSON.stringify(valeur);
}

/**
 * Signe les entrées écrites depuis `base` (la version publiée de départ) :
 * celles qu'on vient d'ajouter, et celles qui existaient sans signature et
 * qu'on vient de remplir ou de modifier. Il leur manque un auteur ou une
 * date : elles prennent `prenom` et `date`. Une entrée déjà signée garde sa
 * signature d'origine, et une entrée qu'on n'a pas touchée n'est jamais
 * signée. Sans `base`, on ne sait pas ce qui a changé : rien n'est signé.
 */
function signerEntrees(contenu, base, prenom, date = aujourdhuiAParis()) {
  if (!base || !prenom) return contenu;

  const avant = new Map();
  paliersDe(base).forEach((palier) =>
    (Array.isArray(palier?.items) ? palier.items : []).forEach((e) => {
      if (e?.id) avant.set(e.id, canonique(e));
    })
  );

  const aSigner = (entree) => {
    if (!entree || typeof entree !== 'object' || (entree.addedBy && entree.addedAt)) return false;
    if (!entree.id || !avant.has(entree.id)) return true; // ajoutée
    return avant.get(entree.id) !== canonique(entree); // modifiée
  };

  const signer = (palier) => {
    if (!Array.isArray(palier?.items)) return palier;
    return {
      ...palier,
      items: palier.items.map((entree) =>
        aSigner(entree)
          ? { ...entree, addedBy: entree.addedBy || prenom, addedAt: entree.addedAt || date }
          : entree
      )
    };
  };

  if (Array.isArray(contenu)) {
    return contenu.map((evenement) =>
      Array.isArray(evenement?.layers) ? { ...evenement, layers: evenement.layers.map(signer) } : evenement
    );
  }
  if (contenu && Array.isArray(contenu.layers)) return { ...contenu, layers: contenu.layers.map(signer) };
  return contenu;
}

module.exports = { signerEntrees, aujourdhuiAParis };
