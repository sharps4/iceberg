const crypto = require('crypto');
const { githubJson, memeSecret } = require('./_github');

/**
 * Fonction serverless Vercel : dépose une image ou un son dans public/medias/
 * du dépôt GitHub, pour qu'il soit servi par le site au prochain déploiement.
 *
 * Le panel l'appelle dès qu'on glisse ou choisit un fichier : il est en ligne
 * avant même qu'on publie l'entrée qui s'en sert. Mêmes variables
 * d'environnement que api/publier.js.
 *
 * Le nom du fichier finit par l'empreinte de son contenu : le même fichier
 * envoyé deux fois n'est écrit qu'une fois, et deux fichiers différents ne
 * peuvent pas s'écraser.
 */

// Après compression dans le navigateur, une photo pèse quelques centaines de
// Ko ; un son part tel quel. Vercel refuse les requêtes de plus de 4,5 Mo,
// base64 compris.
const TAILLE_MAX = 3 * 1024 * 1024;

const FORMATS = {
  image: ['jpg', 'png', 'webp', 'gif', 'avif'],
  audio: ['mp3', 'm4a', 'ogg', 'wav', 'flac', 'webm']
};

const REFUS = {
  image: 'Format non accepté : jpg, png, webp, gif ou avif.',
  audio: 'Format de son non accepté : mp3, m4a, ogg, wav, flac ou webm.'
};
const DOSSIER = 'public/medias';
const ESSAIS_MAX = 3;

/** Le vrai format du fichier, lu dans ses premiers octets : on ne se fie pas au nom. */
function formatDe(octets) {
  const texte = (debut, fin) => octets.subarray(debut, fin).toString('latin1');
  if (octets.length >= 3 && octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) return 'jpg';
  if (octets.length >= 8 && octets.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (octets.length >= 6 && /^GIF8[79]a$/.test(texte(0, 6))) return 'gif';
  if (octets.length >= 12 && texte(0, 4) === 'RIFF' && texte(8, 12) === 'WEBP') return 'webp';
  if (octets.length >= 12 && texte(4, 8) === 'ftyp') {
    const marque = texte(8, 12);
    if (/^avi[fs]$/.test(marque)) return 'avif';
    // Conteneur MP4 : mémos vocaux d'iPhone, enregistreurs Android, iTunes.
    if (/^(M4A |M4B |mp4[12]|isom|iso[2-6]|dash|3gp[4-6])$/.test(marque)) return 'm4a';
    return null;
  }
  if (octets.length >= 12 && texte(0, 4) === 'RIFF' && texte(8, 12) === 'WAVE') return 'wav';
  if (octets.length >= 3 && texte(0, 3) === 'ID3') return 'mp3';
  // Trame MPEG audio sans étiquette ID3 (les couches I à III ; « 00 » est l'AAC brut).
  if (octets.length >= 2 && octets[0] === 0xff && (octets[1] & 0xe0) === 0xe0 && ((octets[1] >> 1) & 3) !== 0) {
    return 'mp3';
  }
  if (octets.length >= 4 && texte(0, 4) === 'OggS') return 'ogg';
  if (octets.length >= 4 && texte(0, 4) === 'fLaC') return 'flac';
  if (octets.length >= 4 && octets.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return 'webm';
  return null;
}

/** « Photo de Léo (2).HEIC » → « photo-de-leo-2 ». */
function nomPropre(nom, parDefaut = 'image') {
  const propre = String(nom || '')
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return propre || parDefaut;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erreur: 'Méthode non autorisée.' });
  }

  const { ADMIN_PASSWORD, GITHUB_TOKEN, GITHUB_REPO } = process.env;
  const branche = process.env.GITHUB_BRANCH || 'main';

  if (!ADMIN_PASSWORD || !GITHUB_TOKEN || !GITHUB_REPO) {
    return res.status(503).json({
      erreur: "L'envoi de fichiers n'est pas encore configuré : il manque des variables d'environnement Vercel."
    });
  }

  const { motDePasse, nom, donnees, auteur } = req.body || {};
  // Les panels d'avant les sons n'envoient pas de genre : ce sont des images.
  const genre = req.body?.genre === 'audio' ? 'audio' : 'image';

  if (typeof motDePasse !== 'string' || !motDePasse || !memeSecret(motDePasse, ADMIN_PASSWORD)) {
    return res.status(401).json({ erreur: 'Mot de passe refusé par le serveur : reconnecte-toi au panel.' });
  }

  if (typeof donnees !== 'string' || !donnees) {
    return res.status(400).json({ erreur: 'Aucun fichier reçu.' });
  }
  if (donnees.length > Math.ceil((TAILLE_MAX * 4) / 3) + 4) {
    return res.status(413).json({ erreur: `${genre === 'audio' ? 'Son trop lourd' : 'Image trop lourde'} : 3 Mo au maximum.` });
  }

  const octets = Buffer.from(donnees, 'base64');
  const format = formatDe(octets);
  if (!format || !FORMATS[genre].includes(format)) {
    return res.status(415).json({ erreur: REFUS[genre] });
  }

  const empreinte = crypto.createHash('sha256').update(octets).digest('hex').slice(0, 8);
  const fichier = `${nomPropre(nom, genre === 'audio' ? 'son' : 'image')}-${empreinte}.${format}`;
  const chemin = `${DOSSIER}/${fichier}`;
  const src = `medias/${fichier}`;
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${chemin}`;
  const signataire = typeof auteur === 'string' ? auteur.replace(/\s+/g, ' ').trim().slice(0, 40) : '';

  try {
    for (let essai = 1; essai <= ESSAIS_MAX; essai += 1) {
      // Déjà là : c'est exactement le même fichier (même empreinte).
      const lu = await githubJson(`${url}?ref=${encodeURIComponent(branche)}`, GITHUB_TOKEN);
      if (lu.statut === 200) return res.status(200).json({ ok: true, src, deja: true });
      if (lu.statut === 401 || lu.statut === 403) {
        return res.status(502).json({ erreur: "GITHUB_TOKEN refusé : vérifie qu'il a le droit d'écrire dans le dépôt." });
      }
      if (lu.statut !== 404) {
        return res.status(502).json({ erreur: `GitHub a répondu ${lu.statut} à la lecture du dossier des médias.` });
      }

      const ecriture = await githubJson(url, GITHUB_TOKEN, {
        method: 'PUT',
        body: JSON.stringify({
          message: `média : ${fichier}${signataire ? ` (${signataire})` : ''}`,
          content: octets.toString('base64'),
          branch: branche
        })
      });

      if (ecriture.statut === 200 || ecriture.statut === 201) {
        return res.status(200).json({
          ok: true,
          src,
          commit: {
            sha: ecriture.corps?.commit?.sha?.slice(0, 7) || null,
            url: ecriture.corps?.commit?.html_url || null
          }
        });
      }
      // Quelqu'un a écrit dans le dépôt au même moment : on relit et on réessaie.
      if (ecriture.statut === 409 || ecriture.statut === 422) continue;

      const detail = ecriture.corps?.message || `statut ${ecriture.statut}`;
      return res.status(502).json({ erreur: `GitHub a refusé le fichier : ${detail}` });
    }

    return res.status(409).json({ erreur: 'Trop d’écritures au même moment. Réessaie dans quelques secondes.' });
  } catch (erreur) {
    return res.status(502).json({ erreur: `Impossible de joindre GitHub : ${erreur.message || 'erreur réseau'}` });
  }
};

module.exports.formatDe = formatDe;
module.exports.nomPropre = nomPropre;
