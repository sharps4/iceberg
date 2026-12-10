/**
 * Porte d'entrée du panel d'administration.
 *
 * ⚠ À lire avant de choisir un mot de passe.
 * Le site est statique : tout ce fichier part dans le bundle JavaScript envoyé
 * au navigateur. N'importe qui peut l'ouvrir. On ne stocke donc pas le mot de
 * passe en clair mais son empreinte SHA-256 — ça évite de laisser le mot de
 * passe lisible dans un dépôt public, rien de plus. Quelqu'un de motivé pourra
 * toujours le casser, et de toute façon les modifications faites ici restent
 * locales au navigateur. Ne réutilise pas un mot de passe qui te sert ailleurs.
 *
 * Pour le changer, colle ceci dans la console du navigateur avec ton nouveau
 * mot de passe, puis remplace la constante ci-dessous par ce qu'elle affiche :
 *
 *   crypto.subtle.digest('SHA-256', new TextEncoder().encode('MON-MOT-DE-PASSE'))
 *     .then(b => console.log([...new Uint8Array(b)]
 *       .map(o => o.toString(16).padStart(2, '0')).join('')));
 */
const EMPREINTE = '32b200dd02aa4b06e12de41d3a3853167cbc6ca963b723059c9d2293a642a009';

const CLE_SESSION = 'iceberg:admin';
const CLE_SECRET = 'iceberg:admin:secret';

async function empreinteDe(texte) {
  const octets = new TextEncoder().encode(texte);
  const condense = await window.crypto.subtle.digest('SHA-256', octets);
  return [...new Uint8Array(condense)].map((o) => o.toString(16).padStart(2, '0')).join('');
}

/**
 * Renvoie null si le mot de passe est bon, sinon un message à afficher.
 * `crypto.subtle` n'existe qu'en HTTPS et sur localhost : ailleurs, on refuse
 * plutôt que de laisser passer.
 */
export async function verifier(motDePasse) {
  if (!window.crypto?.subtle) {
    return "Le panel demande une connexion sécurisée (https ou localhost).";
  }

  try {
    const obtenue = await empreinteDe(motDePasse);
    if (obtenue !== EMPREINTE) return 'Mot de passe incorrect.';
  } catch {
    return 'Vérification impossible sur ce navigateur.';
  }

  try {
    window.sessionStorage.setItem(CLE_SESSION, '1');
    // Gardé le temps de l'onglet : le bouton « Publier » le renvoie au serveur,
    // qui est seul à pouvoir le valider pour de bon.
    window.sessionStorage.setItem(CLE_SECRET, motDePasse);
  } catch {
    /* Session non mémorisée : il faudra retaper le mot de passe. Pas bloquant. */
  }
  return null;
}

/** Le mot de passe saisi à la connexion, s'il a pu être gardé. */
export function motDePasseSession() {
  try {
    return window.sessionStorage.getItem(CLE_SECRET) || '';
  } catch {
    return '';
  }
}

/** Vrai si le mot de passe a déjà été donné dans cet onglet. */
export function dejaConnecte() {
  try {
    return window.sessionStorage.getItem(CLE_SESSION) === '1';
  } catch {
    return false;
  }
}

export function deconnecter() {
  try {
    window.sessionStorage.removeItem(CLE_SESSION);
    window.sessionStorage.removeItem(CLE_SECRET);
  } catch {
    /* rien à faire */
  }
}
