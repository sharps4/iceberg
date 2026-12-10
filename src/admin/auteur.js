/**
 * Qui édite. Le prénom est demandé une fois dans le panel et gardé dans ce
 * navigateur : il signe les nouvelles entrées (« Ajouté par Léo ») et les
 * notifications de publication.
 */

const CLE = 'iceberg:prenom';
export const PRENOM_MAX = 40;

export function lirePrenom() {
  try {
    return (window.localStorage.getItem(CLE) || '').trim();
  } catch {
    return '';
  }
}

export function enregistrerPrenom(prenom) {
  const propre = String(prenom || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PRENOM_MAX);
  try {
    if (propre) window.localStorage.setItem(CLE, propre);
    else window.localStorage.removeItem(CLE);
  } catch {
    /* navigation privée : le prénom ne sera pas retenu */
  }
  return propre;
}

/** La date du jour, en heure locale : « 2026-03-12 ». */
export function aujourdhui(date = new Date()) {
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const jour = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mois}-${jour}`;
}

/** Les paliers d'un fichier de contenu : grand iceberg (objet) ou événements (liste). */
function paliersDe(contenu) {
  if (Array.isArray(contenu)) return contenu.flatMap((e) => (Array.isArray(e?.layers) ? e.layers : []));
  return Array.isArray(contenu?.layers) ? contenu.layers : [];
}

/**
 * Signe les entrées ajoutées depuis `base` (la version publiée de départ) :
 * celles qui n'ont pas encore d'auteur ou de date prennent `prenom` et la
 * date du jour. Les entrées déjà publiées ne sont jamais touchées. Sans
 * `base`, on ne sait pas ce qui est nouveau : rien n'est signé.
 */
export function signerAjouts(contenu, base, prenom, date = aujourdhui()) {
  if (!base || !prenom) return contenu;

  const connues = new Set();
  paliersDe(base).forEach((palier) =>
    (Array.isArray(palier?.items) ? palier.items : []).forEach((e) => e?.id && connues.add(e.id))
  );

  const signer = (palier) => {
    if (!Array.isArray(palier?.items)) return palier;
    return {
      ...palier,
      items: palier.items.map((entree) =>
        !entree || (entree.id && connues.has(entree.id)) || (entree.addedBy && entree.addedAt)
          ? entree
          : { ...entree, addedBy: entree.addedBy || prenom, addedAt: entree.addedAt || date }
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
