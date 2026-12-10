import { motDePasseSession } from './auth';
import { lirePrenom } from './auteur';
import { retenirApercu } from '../utils/media';

/**
 * Images et sons pris sur l'appareil, déposés dans public/medias/ du dépôt
 * par api/media.js. Les images sont d'abord réduites dans le navigateur ; les
 * sons partent tels quels (le navigateur ne sait pas les compresser).
 */

// Assez pour la grande vue d'une fiche, sans envoyer une photo de 12 Mpx.
const COTE_MAX = 1600;
const QUALITE = 0.85;
// En dessous, une image déjà à la bonne taille part telle quelle.
const DEJA_LEGERE = 400 * 1024;
// Doit rester sous la limite du serveur (api/media.js).
export const TAILLE_MAX = 3 * 1024 * 1024;

const RECOMPRESSABLES = ['image/jpeg', 'image/png', 'image/webp'];

// Certains systèmes ne donnent pas de type aux .opus ou .m4a : on regarde aussi le nom.
const EXTENSIONS_SON = /\.(mp3|m4a|ogg|oga|opus|wav|flac|webm)$/i;

/** Vrai si le fichier semble être du genre voulu : « image » ou « audio ». */
export function estDuGenre(fichier, genre) {
  if (!fichier) return false;
  const type = typeof fichier.type === 'string' ? fichier.type : '';
  if (type.startsWith(`${genre}/`)) return true;
  return genre === 'audio' && !type.startsWith('image/') && EXTENSIONS_SON.test(fichier.name || '');
}

export const estImage = (fichier) => estDuGenre(fichier, 'image');

function enMo(octets) {
  return `${(octets / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}

async function decoder(fichier) {
  if (typeof window.createImageBitmap === 'function') {
    return window.createImageBitmap(fichier, { imageOrientation: 'from-image' });
  }
  const url = URL.createObjectURL(fichier);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function versBlob(canvas, type, qualite) {
  return new Promise((resoudre) => canvas.toBlob(resoudre, type, qualite));
}

function aDeLaTransparence(contexte, largeur, hauteur) {
  const { data } = contexte.getImageData(0, 0, largeur, hauteur);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 255) return true;
  }
  return false;
}

/**
 * Renvoie le fichier à envoyer : réduit à 1600 px de côté et compressé
 * (WebP, ou JPEG / PNG si le navigateur ne sait pas écrire de WebP). Les GIF
 * partent tels quels pour garder leur animation. Lève une erreur au message
 * lisible si l'image ne peut pas partir.
 */
export async function preparerImage(fichier) {
  if (fichier.type === 'image/svg+xml') {
    throw new Error('Les SVG ne sont pas acceptés : exporte-le en PNG.');
  }

  if (fichier.type === 'image/gif') {
    if (fichier.size > TAILLE_MAX) throw new Error(`GIF trop lourd (${enMo(fichier.size)}, 3 Mo au maximum).`);
    return fichier;
  }

  let image;
  try {
    image = await decoder(fichier);
  } catch {
    throw new Error('Ce navigateur ne sait pas lire ce fichier. Convertis-le en JPG ou PNG.');
  }

  const largeur = image.width;
  const hauteur = image.height;
  const echelle = Math.min(1, COTE_MAX / Math.max(largeur, hauteur));
  const original = RECOMPRESSABLES.includes(fichier.type) ? fichier : null;

  if (original && echelle === 1 && fichier.size <= DEJA_LEGERE) {
    image.close?.();
    return original;
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(largeur * echelle));
  canvas.height = Math.max(1, Math.round(hauteur * echelle));
  const contexte = canvas.getContext('2d');
  contexte.imageSmoothingQuality = 'high';
  contexte.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close?.();

  let blob = await versBlob(canvas, 'image/webp', QUALITE);
  if (!blob || blob.type !== 'image/webp') {
    blob = aDeLaTransparence(contexte, canvas.width, canvas.height)
      ? await versBlob(canvas, 'image/png')
      : await versBlob(canvas, 'image/jpeg', QUALITE);
  }
  if (!blob) throw new Error('Compression impossible sur ce navigateur.');

  // Recompresser n'a rien fait gagner : on garde l'original.
  const choisi = original && echelle === 1 && original.size <= blob.size ? original : blob;
  if (choisi.size > TAILLE_MAX) throw new Error(`Image trop lourde (${enMo(choisi.size)}, 3 Mo au maximum).`);
  return choisi;
}

/** Un son part tel quel : on vérifie seulement qu'il passe la limite. */
export function preparerSon(fichier) {
  if (fichier.size > TAILLE_MAX) {
    throw new Error(`Son trop lourd (${enMo(fichier.size)}, 3 Mo au maximum) : exporte-le en mp3.`);
  }
  return fichier;
}

function enBase64(blob) {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(String(lecteur.result).replace(/^data:[^,]*,/, ''));
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(blob);
  });
}

/**
 * Prépare et envoie une image (`genre` « image ») ou un son (« audio »).
 * Renvoie `{ ok, src }` (« medias/… », à mettre dans le champ) ou
 * `{ ok: false, message }` — jamais d'exception.
 */
export async function envoyerMedia(fichier, genre = 'image') {
  const motDePasse = motDePasseSession();
  if (!motDePasse) {
    return { ok: false, message: 'Reconnecte-toi au panel pour envoyer des fichiers.' };
  }

  let pret;
  let donnees;
  try {
    pret = genre === 'audio' ? preparerSon(fichier) : await preparerImage(fichier);
    donnees = await enBase64(pret);
  } catch (erreur) {
    return { ok: false, message: erreur.message || 'Fichier illisible.' };
  }

  let reponse;
  try {
    reponse = await fetch('/api/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ motDePasse, nom: fichier.name, genre, donnees, auteur: lirePrenom() })
    });
  } catch {
    return { ok: false, message: 'Serveur injoignable. Vérifie ta connexion.' };
  }

  let corps = null;
  try {
    corps = JSON.parse(await reponse.text());
  } catch {
    corps = null;
  }

  // En local, `npm start` répond la page d'accueil à toute URL inconnue.
  if (!corps) {
    return { ok: false, message: "L'envoi de fichiers ne marche que sur le site déployé." };
  }
  if (!reponse.ok || !corps.src) {
    return { ok: false, message: corps.erreur || `Échec de l'envoi (${reponse.status}).` };
  }

  // Le fichier ne sera servi par le site qu'après le redéploiement : d'ici là,
  // l'aperçu (panel et site) montre la copie locale.
  if (typeof URL.createObjectURL === 'function') retenirApercu(corps.src, URL.createObjectURL(pret));
  return { ok: true, src: corps.src };
}

export const envoyerImage = (fichier) => envoyerMedia(fichier, 'image');

/** « cri_de-nico.mp3 » → « Cri de nico » : un titre de départ pour un son. */
export function titreDepuisNom(nom) {
  const titre = String(nom || '')
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return titre ? titre.charAt(0).toUpperCase() + titre.slice(1) : '';
}
