const crypto = require('crypto');
const { fusionner, egal, completerIdentifiants } = require('./_fusion');
const { notifier } = require('./_notification');
const { signerEntrees } = require('./_signature');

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
 *   DISCORD_WEBHOOK_URL  l'adresse d'un webhook Discord : chaque publication y
 *                   est annoncée (voir api/_notification.js).
 *   SITE_URL        l'adresse publique du site, pour les liens de ces
 *                   annonces. Par défaut, celle par laquelle on a publié.
 */

const FICHIERS_AUTORISES = ['iceberg.json', 'evenements.json'];
const TAILLE_MAX = 2 * 1024 * 1024;
// Si quelqu'un publie pile entre notre lecture et notre écriture, GitHub
// refuse l'écriture : on relit, on refusionne et on réessaie.
const ESSAIS_MAX = 3;

/** L'adresse du site, pour les liens des notifications. */
function adresseDuSite(req) {
  const imposee = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^\s/]+$/i.test(imposee)) return imposee;
  const entetes = req.headers || {};
  const hote = String(entetes['x-forwarded-host'] || entetes.host || '').split(',')[0].trim();
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(hote)) return null;
  const protocole = String(entetes['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return `${protocole === 'http' ? 'http' : 'https'}://${hote}`;
}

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

/**
 * Lit le fichier de contenu tel qu'il est sur GitHub : son sha (exigé pour
 * l'écraser) et son contenu décodé. Renvoie `{ erreur, statut }` en cas d'échec.
 */
async function lireFichier(depot, chemin, branche, jeton) {
  const url = `https://api.github.com/repos/${depot}/contents/${chemin}?ref=${encodeURIComponent(branche)}`;
  const lu = await githubJson(url, jeton);

  if (lu.statut === 404) {
    return { statut: 404, erreur: `${chemin} est introuvable sur la branche ${branche}.` };
  }
  if (lu.statut === 401 || lu.statut === 403) {
    return {
      statut: 502,
      erreur: "GITHUB_TOKEN refusé : vérifie qu'il a le droit d'écrire dans le dépôt."
    };
  }
  if (lu.statut >= 400 || !lu.corps?.sha) {
    return { statut: 502, erreur: `GitHub a répondu ${lu.statut} à la lecture du fichier.` };
  }

  // Au-delà de 1 Mo, l'API « contents » ne renvoie pas le contenu : on passe
  // par le blob, qui n'a pas cette limite.
  let base64 = lu.corps.content;
  if (!base64) {
    const blob = await githubJson(
      `https://api.github.com/repos/${depot}/git/blobs/${lu.corps.sha}`,
      jeton
    );
    if (blob.statut >= 400 || typeof blob.corps?.content !== 'string') {
      return { statut: 502, erreur: `GitHub a répondu ${blob.statut} à la lecture du fichier.` };
    }
    base64 = blob.corps.content;
  }

  let donnees;
  try {
    const texte = Buffer.from(base64, 'base64').toString('utf8').replace(/^﻿/, '');
    donnees = JSON.parse(texte);
  } catch {
    donnees = undefined;
  }
  return { sha: lu.corps.sha, donnees };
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

  const { motDePasse, fichier, contenu, base, message, auteur } = req.body || {};

  if (typeof motDePasse !== 'string' || !motDePasse || !memeSecret(motDePasse, ADMIN_PASSWORD)) {
    return res.status(401).json({ erreur: 'Mot de passe refusé par le serveur.' });
  }

  if (!FICHIERS_AUTORISES.includes(fichier)) {
    return res.status(400).json({ erreur: 'Fichier non autorisé.' });
  }

  if (!contenuValide(fichier, contenu)) {
    return res.status(400).json({ erreur: `Le contenu envoyé n'a pas la forme d'un ${fichier}.` });
  }

  // `base` : la version du site sur laquelle le brouillon a été commencé. Avec
  // elle, on ne publie que ce que le brouillon a changé, par-dessus la version
  // en ligne. Sans elle (ancienne version du panel), le brouillon remplace tout.
  const signataire = typeof auteur === 'string' ? auteur.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
  if (!signataire) {
    return res.status(400).json({ erreur: 'Indique ton prénom dans le panel avant de publier.' });
  }

  const avecBase = base !== undefined && base !== null;
  if (avecBase && !contenuValide(fichier, base)) {
    return res.status(400).json({
      erreur: `La version de départ envoyée n'a pas la forme d'un ${fichier}.`
    });
  }

  // Ce que le brouillon ajoute ou remplit sans signature prend le prénom et
  // la date du jour. C'est fait ici plutôt que dans le panel : un onglet
  // ouvert avant une mise à jour du site signe donc lui aussi.
  const signe = avecBase ? signerEntrees(contenu, base, signataire) : contenu;

  const chemin = `src/data/${fichier}`;

  try {
    for (let essai = 1; essai <= ESSAIS_MAX; essai += 1) {
      const actuel = await lireFichier(GITHUB_REPO, chemin, branche, GITHUB_TOKEN);
      if (actuel.erreur) return res.status(actuel.statut).json({ erreur: actuel.erreur });

      const enLigneLisible = contenuValide(fichier, actuel.donnees);
      if (avecBase && !enLigneLisible) {
        return res.status(502).json({
          erreur: `${chemin} n'est pas un JSON valide sur GitHub : impossible d'y ajouter tes modifications.`
        });
      }

      const fusionne = avecBase ? fusionner(base, signe, actuel.donnees) : signe;
      const final = completerIdentifiants(fusionne);

      if (!contenuValide(fichier, final)) {
        return res.status(500).json({ erreur: 'La fusion a produit un contenu invalide. Rien n’a été publié.' });
      }

      // Même sérialisation que le bouton « Exporter » : le fichier reste stable
      // d'une publication à l'autre, donc les diffs restent lisibles.
      const texte = `${JSON.stringify(final, null, 2)}\n`;
      if (Buffer.byteLength(texte, 'utf8') > TAILLE_MAX) {
        return res.status(413).json({ erreur: 'Contenu trop volumineux.' });
      }

      // Des modifications publiées entre-temps par quelqu'un d'autre ont été gardées ?
      const fusion = avecBase && !egal(fusionne, signe);

      if (enLigneLisible && egal(final, actuel.donnees)) {
        return res.status(200).json({ ok: true, identique: true, fusion, contenu: final, commit: null });
      }

      const ecriture = await githubJson(
        `https://api.github.com/repos/${GITHUB_REPO}/contents/${chemin}`,
        GITHUB_TOKEN,
        {
          method: 'PUT',
          body: JSON.stringify({
            message: (typeof message === 'string' && message.trim()) || `contenu : ${fichier}`,
            content: Buffer.from(texte, 'utf8').toString('base64'),
            sha: actuel.sha,
            branch: branche
          })
        }
      );

      // Quelqu'un a publié entre notre lecture et notre écriture : on recommence.
      if (ecriture.statut === 409) continue;

      if (ecriture.statut >= 400) {
        const detail = ecriture.corps?.message || `statut ${ecriture.statut}`;
        return res.status(502).json({ erreur: `GitHub a refusé l'écriture : ${detail}` });
      }

      // Publication faite : on prévient le groupe (si c'est configuré).
      const notification = enLigneLisible
        ? await notifier({
            webhook: process.env.DISCORD_WEBHOOK_URL,
            avant: actuel.donnees,
            apres: final,
            auteur: signataire,
            site: adresseDuSite(req)
          })
        : 'inactive';

      return res.status(200).json({
        ok: true,
        identique: false,
        fusion,
        notification,
        contenu: final,
        commit: {
          sha: ecriture.corps?.commit?.sha?.slice(0, 7) || null,
          url: ecriture.corps?.commit?.html_url || null
        }
      });
    }

    return res.status(409).json({
      erreur: 'Trop de publications au même moment. Réessaie dans quelques secondes.'
    });
  } catch (erreur) {
    return res.status(502).json({
      erreur: `Impossible de joindre GitHub : ${erreur.message || 'erreur réseau'}`
    });
  }
};
