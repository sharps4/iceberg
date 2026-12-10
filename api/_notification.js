'use strict';

/**
 * Prévient le groupe sur Discord après chaque publication :
 *
 *   🧊 Léo a publié sur l'iceberg
 *   ➕ GT3RS de Léo · Logo-Tier            (lien direct vers la fiche)
 *   ✏️ Modifiée : Les micro-ondes
 *
 * Facultatif : il suffit d'ajouter la variable DISCORD_WEBHOOK_URL sur Vercel
 * (Discord → Paramètres du serveur → Intégrations → Webhooks → Nouveau webhook
 * → Copier l'URL). Sans elle, rien n'est envoyé. Un échec d'envoi n'empêche
 * jamais la publication.
 */

const { egal } = require('./_fusion');

const WEBHOOK_DISCORD = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;
const LIMITE_MESSAGE = 1900; // Discord refuse au-delà de 2000 caractères
const AJOUTS_LISTES = 8;
const MODIFS_LISTEES = 5;
const DELAI_MS = 4000;

/** Toutes les entrées identifiées d'un fichier, avec l'endroit où elles vivent. */
function entreesDe(contenu) {
  const entrees = new Map();
  const parcourir = (layers, prefixe) => {
    (Array.isArray(layers) ? layers : []).forEach((palier) => {
      (Array.isArray(palier?.items) ? palier.items : []).forEach((entree) => {
        if (entree && typeof entree.id === 'string') {
          entrees.set(entree.id, {
            entree,
            ou: prefixe ? `${prefixe} › ${palier.title || ''}` : palier.title || ''
          });
        }
      });
    });
  };
  if (Array.isArray(contenu)) {
    contenu.forEach((evenement) => parcourir(evenement?.layers, evenement?.title || evenement?.id));
  } else if (contenu && typeof contenu === 'object') {
    parcourir(contenu.layers, null);
  }
  return entrees;
}

/** Le même contenu sans les entrées : pour savoir si autre chose a bougé. */
function sansEntrees(contenu) {
  const vider = (layers) =>
    (Array.isArray(layers) ? layers : []).map((p) => ({ ...p, items: undefined }));
  if (Array.isArray(contenu)) {
    return contenu.map((e) => ({ ...e, layers: vider(e?.layers) }));
  }
  if (contenu && typeof contenu === 'object') return { ...contenu, layers: vider(contenu.layers) };
  return contenu;
}

/** Ce qui a changé entre deux versions d'un fichier de contenu. */
function resumer(avant, apres) {
  const a = entreesDe(avant);
  const b = entreesDe(apres);

  const ajoutees = [...b.values()].filter((x) => !a.has(x.entree.id));
  const modifiees = [...b.values()].filter(
    (x) => a.has(x.entree.id) && !egal(a.get(x.entree.id).entree, x.entree)
  );
  const retirees = [...a.values()].filter((x) => !b.has(x.entree.id));

  const evenementsAvant = new Set(Array.isArray(avant) ? avant.map((e) => e?.id) : []);
  const nouveauxEvenements = Array.isArray(apres)
    ? apres.filter((e) => e && !evenementsAvant.has(e.id))
    : [];

  return {
    ajoutees,
    modifiees,
    retirees,
    nouveauxEvenements,
    retouches: !egal(sansEntrees(avant), sansEntrees(apres))
  };
}

/** Le texte tel quel dans Discord : on neutralise sa mise en forme. */
function echapper(texte) {
  return String(texte || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/([\\*_~`|[\]<>])/g, '\\$1')
    .slice(0, 120);
}

function lien(titre, site, id) {
  const texte = echapper(titre) || 'sans titre';
  // Les chevrons évitent qu'un aperçu du site s'affiche sous chaque lien.
  return site ? `[${texte}](<${site}/#${id}>)` : `**${texte}**`;
}

/** pluriel(2, 'autre', 'entrée') → « 2 autres entrées » : chaque mot s'accorde. */
function pluriel(n, ...mots) {
  return `${n} ${mots.map((mot) => `${mot}${n > 1 ? 's' : ''}`).join(' ')}`;
}

/** Le message à envoyer, ou null s'il n'y a rien à dire. */
function construireMessage({ avant, apres, auteur, site }) {
  const r = resumer(avant, apres);
  const lignes = [];

  r.nouveauxEvenements.forEach((e) => {
    lignes.push(`🆕 Nouvel iceberg d'événement : **${echapper(e.title || e.id)}**`);
  });

  r.ajoutees.slice(0, AJOUTS_LISTES).forEach(({ entree, ou }) => {
    lignes.push(`➕ ${lien(entree.title, site, entree.id)}${ou ? ` · ${echapper(ou)}` : ''}`);
  });
  if (r.ajoutees.length > AJOUTS_LISTES) {
    lignes.push(`➕ … et ${pluriel(r.ajoutees.length - AJOUTS_LISTES, 'autre', 'entrée')}`);
  }

  if (r.modifiees.length) {
    const noms = r.modifiees
      .slice(0, MODIFS_LISTEES)
      .map(({ entree }) => lien(entree.title, site, entree.id));
    const reste = r.modifiees.length - noms.length;
    lignes.push(
      `✏️ ${r.modifiees.length > 1 ? 'Modifiées' : 'Modifiée'} : ${noms.join(', ')}${
        reste > 0 ? ` et ${reste} autre${reste > 1 ? 's' : ''}` : ''
      }`
    );
  }

  if (r.retirees.length) lignes.push(`🗑️ ${pluriel(r.retirees.length, 'entrée', 'retirée')}`);
  if (r.retouches && !r.nouveauxEvenements.length) lignes.push('🔧 Retouches sur les paliers');

  if (!lignes.length) return null;

  const qui = auteur ? `**${echapper(auteur)}** a publié` : 'Nouvelle publication';
  const entete = `🧊 ${qui} sur l'iceberg${site ? ` — <${site}>` : ''}`;

  let message = [entete, ...lignes].join('\n');
  if (message.length > LIMITE_MESSAGE) message = `${message.slice(0, LIMITE_MESSAGE - 1)}…`;
  return message;
}

/**
 * Envoie la notification. Renvoie « envoyee », « echec » ou « inactive » (pas
 * de webhook configuré, ou rien à signaler). Ne lève jamais d'exception.
 */
async function notifier({ webhook, avant, apres, auteur, site }) {
  const adresse = String(webhook || '').trim();
  if (!WEBHOOK_DISCORD.test(adresse)) return 'inactive';

  const content = construireMessage({ avant, apres, auteur, site });
  if (!content) return 'inactive';

  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), DELAI_MS);
  try {
    const reponse = await fetch(adresse, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: "L'iceberg",
        content,
        // Personne n'est mentionné, même si un titre contient @everyone.
        allowed_mentions: { parse: [] }
      }),
      signal: controle.signal
    });
    return reponse.status >= 200 && reponse.status < 300 ? 'envoyee' : 'echec';
  } catch {
    return 'echec';
  } finally {
    clearTimeout(minuteur);
  }
}

module.exports = { notifier, construireMessage, resumer };
