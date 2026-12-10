/**
 * Qui édite. Le prénom est demandé une fois dans le panel, gardé dans ce
 * navigateur et envoyé à chaque publication : le serveur s'en sert pour signer
 * les entrées (« Ajouté par Léo », voir api/_signature.js) et la notification.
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
