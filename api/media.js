const crypto = require('crypto');
const { githubJson, memeSecret } = require('./_github');

/**
 * Fonction serverless Vercel : dépose une image dans public/medias/ du dépôt
 * GitHub, pour qu'elle soit servie par le site au prochain déploiement.
 *
 * Le panel l'appelle dès qu'on glisse ou choisit une image : le fichier est en
 * ligne avant même qu'on publie l'entrée qui s'en sert. Mêmes variables
 * d'environnement que api/publier.js.
 *
 * Le nom du fichier finit par l'empreinte de son contenu : la même image
 * envoyée deux fois n'est écrite qu'une fois, et deux images différentes ne
 * peuvent pas s'écraser.
 */

// Après compression dans le navigateur, une photo pèse quelques centaines de
// Ko. Vercel refuse les requêtes de plus de 4,5 Mo, base64 compris.
const TAILLE_MAX = 3 * 1024 * 1024;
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
  if (octets.length >= 12 && texte(4, 8) === 'ftyp' && /^avi[fs]$/.test(texte(8, 12))) return 'avif';
  return null;
}

/** « Photo de Léo (2).HEIC » → « photo-de-leo-2 ». */
function nomPropre(nom) {
  const propre = String(nom || '')
    .replace(/\.[a-z0-9]{1,5}$/i, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return propre || 'image';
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
      erreur: "L'envoi d'images n'est pas encore configuré : il manque des variables d'environnement Vercel."
    });
  }

  const { motDePasse, nom, donnees, auteur } = req.body || {};

  if (typeof motDePasse !== 'string' || !motDePasse || !memeSecret(motDePasse, ADMIN_PASSWORD)) {
    return res.status(401).json({ erreur: 'Mot de passe refusé par le serveur : reconnecte-toi au panel.' });
  }

  if (typeof donnees !== 'string' || !donnees) {
    return res.status(400).json({ erreur: 'Aucune image reçue.' });
  }
  if (donnees.length > Math.ceil((TAILLE_MAX * 4) / 3) + 4) {
    return res.status(413).json({ erreur: 'Image trop lourde : 3 Mo au maximum.' });
  }

  const octets = Buffer.from(donnees, 'base64');
  const format = formatDe(octets);
  if (!format) {
    return res.status(415).json({ erreur: 'Format non accepté : jpg, png, webp, gif ou avif.' });
  }

  const empreinte = crypto.createHash('sha256').update(octets).digest('hex').slice(0, 8);
  const fichier = `${nomPropre(nom)}-${empreinte}.${format}`;
  const chemin = `${DOSSIER}/${fichier}`;
  const src = `medias/${fichier}`;
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${chemin}`;
  const signataire = typeof auteur === 'string' ? auteur.replace(/\s+/g, ' ').trim().slice(0, 40) : '';

  try {
    for (let essai = 1; essai <= ESSAIS_MAX; essai += 1) {
      // Déjà là : c'est exactement la même image (même empreinte).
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
      return res.status(502).json({ erreur: `GitHub a refusé l'image : ${detail}` });
    }

    return res.status(409).json({ erreur: 'Trop d’écritures au même moment. Réessaie dans quelques secondes.' });
  } catch (erreur) {
    return res.status(502).json({ erreur: `Impossible de joindre GitHub : ${erreur.message || 'erreur réseau'}` });
  }
};

module.exports.formatDe = formatDe;
module.exports.nomPropre = nomPropre;
