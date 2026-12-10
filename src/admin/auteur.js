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

/** Comparaison profonde, sans tenir compte de l'ordre des clés. */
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
 * date : elles prennent `prenom` et la date du jour. Une entrée déjà signée
 * garde sa signature d'origine, et une entrée qu'on n'a pas touchée n'est
 * jamais signée. Sans `base`, on ne sait pas ce qui a changé : rien n'est
 * signé.
 */
export function signerEntrees(contenu, base, prenom, date = aujourdhui()) {
  if (!base || !prenom) return contenu;

  const avant = new Map();
  paliersDe(base).forEach((palier) =>
    (Array.isArray(palier?.items) ? palier.items : []).forEach((e) => {
      if (e?.id) avant.set(e.id, canonique(e));
    })
  );

  const aSigner = (entree) => {
    if (!entree || (entree.addedBy && entree.addedAt)) return false;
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
