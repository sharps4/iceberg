const crypto = require('crypto');

/**
 * Fonction serverless Vercel : écrit un fichier de contenu dans le dépôt
 * GitHub, ce qui déclenche un redéploiement.
 *
 * Trois variables d'environnement à régler sur Vercel
 * (Settings → Environment Variables, pour Production ET Preview) :
 *
 *   ADMIN_PASSWORD  le mot de passe du panel. Contrairement à celui du bundle,
 *                   celui-ci n'est jamais envoyé au navigateur : c'est lui qui
 *                   protège réellement la publication.
 *   GITHUB_TOKEN    un jeton d'accès personnel GitHub ayant le droit d'écrire
 *                   dans le dépôt (fine-grained : Contents → Read and write).
 *   GITHUB_REPO     « proprietaire/depot », par exemple « sharps4/iceberg ».
 *
 * Facultatif :
 *   GITHUB_BRANCH   la branche à écrire (« main » par défaut).
 */

const FICHIERS_AUTORISES = ['iceberg.json', 'evenements.json'];
const TAILLE_MAX = 2 * 1024 * 1024;

function memeSecret(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function contenuValide(fichier, contenu) {
  if (fichier === 'evenements.json') {
    return Array.isArray(contenu);
  }
  return (
    contenu &&
    typeof contenu === 'object' &&
    !Array.isArray(contenu) &&
    contenu.surface &&
    Array.isArray(contenu.layers)
  );
}

async function githubJson(url, jeton, options = {}) {
  const reponse = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${jeton}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'iceberg-la-manu',
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    }
  });

  const texte = await reponse.text();
  let corps = null;
  try {
    corps = texte ? JSON.parse(texte) : null;
  } catch {
    corps = null;
  }
  return { statut: reponse.status, corps, texte };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erreur: 'Méthode non autorisée.' });
  }

  const { ADMIN_PASSWORD, GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH } = process.env;
  const branche = GITHUB_BRANCH || 'main';

  const manquantes = [
    !ADMIN_PASSWORD && 'ADMIN_PASSWORD',
    !GITHUB_TOKEN && 'GITHUB_TOKEN',
    !GITHUB_REPO && 'GITHUB_REPO'
  ].filter(Boolean);

  if (manquantes.length) {
    return res.status(503).json({
      erreur: `Publication pas encore configurée : il manque ${manquantes.join(', ')} dans les variables d'environnement Vercel.`
    });
  }

  const { motDePasse, fichier, contenu, message } = req.body || {};

  if (typeof motDePasse !== 'string' || !motDePasse || !memeSecret(motDePasse, ADMIN_PASSWORD)) {
    return res.status(401).json({ erreur: 'Mot de passe refusé par le serveur.' });
  }

  if (!FICHIERS_AUTORISES.includes(fichier)) {
    return res.status(400).json({ erreur: 'Fichier non autorisé.' });
  }

  if (!contenuValide(fichier, contenu)) {
    return res.status(400).json({ erreur: `Le contenu envoyé n'a pas la forme d'un ${fichier}.` });
  }

  // Même sérialisation que le bouton « Exporter » : le fichier reste stable
  // d'une publication à l'autre, donc les diffs restent lisibles.
  const texte = `${JSON.stringify(contenu, null, 2)}\n`;
  if (Buffer.byteLength(texte, 'utf8') > TAILLE_MAX) {
    return res.status(413).json({ erreur: 'Contenu trop volumineux.' });
  }

  const chemin = `src/data/${fichier}`;
  const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${chemin}`;

  try {
    // Le sha du fichier actuel : GitHub refuse d'écraser sans lui, ce qui évite
    // d'écraser une publication faite entre-temps par quelqu'un d'autre.
    const actuel = await githubJson(`${url}?ref=${encodeURIComponent(branche)}`, GITHUB_TOKEN);

    if (actuel.statut === 404) {
      return res.status(404).json({
        erreur: `${chemin} est introuvable sur la branche ${branche}.`
      });
    }
    if (actuel.statut === 401 || actuel.statut === 403) {
      return res.status(502).json({
        erreur: "GITHUB_TOKEN refusé : vérifie qu'il a le droit d'écrire dans le dépôt."
      });
    }
    if (actuel.statut >= 400) {
      return res.status(502).json({
        erreur: `GitHub a répondu ${actuel.statut} à la lecture du fichier.`
      });
    }

    const ecriture = await githubJson(url, GITHUB_TOKEN, {
      method: 'PUT',
      body: JSON.stringify({
        message: (typeof message === 'string' && message.trim()) || `contenu : ${fichier}`,
        content: Buffer.from(texte, 'utf8').toString('base64'),
        sha: actuel.corps.sha,
        branch: branche
      })
    });

    if (ecriture.statut === 409) {
      return res.status(409).json({
        erreur: 'Quelqu’un a publié entre-temps. Recharge la page et recommence.'
      });
    }
    if (ecriture.statut >= 400) {
      const detail = ecriture.corps?.message || `statut ${ecriture.statut}`;
      return res.status(502).json({ erreur: `GitHub a refusé l'écriture : ${detail}` });
    }

    const identique = ecriture.corps?.content?.sha === actuel.corps.sha;

    return res.status(200).json({
      ok: true,
      identique,
      commit: {
        sha: ecriture.corps?.commit?.sha?.slice(0, 7) || null,
        url: ecriture.corps?.commit?.html_url || null
      }
    });
  } catch (erreur) {
    return res.status(502).json({
      erreur: `Impossible de joindre GitHub : ${erreur.message || 'erreur réseau'}`
    });
  }
};
