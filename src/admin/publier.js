/**
 * Appelle la fonction serverless qui écrit le fichier dans le dépôt.
 * `base` : la version sur laquelle le brouillon a été commencé ; le serveur
 * s'en sert pour ne publier que ce qui a changé.
 * Renvoie toujours `{ ok, message, lien, contenu }` — jamais d'exception à
 * attraper côté formulaire. `contenu` : la version désormais en ligne.
 */
export default async function publier({ motDePasse, fichier, contenu, base, auteur, message }) {
  let reponse;
  try {
    reponse = await fetch('/api/publier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ motDePasse, fichier, contenu, base, auteur, message })
    });
  } catch {
    return { ok: false, message: 'Serveur injoignable. Vérifie ta connexion.' };
  }

  const brut = await reponse.text();
  let corps = null;
  try {
    corps = brut ? JSON.parse(brut) : null;
  } catch {
    corps = null;
  }

  // En local, `npm start` sert la page d'accueil pour toute URL inconnue :
  // on reçoit du HTML au lieu du JSON attendu.
  if (!corps) {
    return {
      ok: false,
      message:
        "La publication n'existe que sur le site déployé — en local, utilise « Exporter »."
    };
  }

  if (!reponse.ok) {
    return { ok: false, message: corps.erreur || `Échec (${reponse.status}).` };
  }

  const contenuEnLigne = corps.contenu ?? null;

  if (corps.identique) {
    return {
      ok: true,
      message: 'Le dépôt contenait déjà exactement ce contenu.',
      contenu: contenuEnLigne
    };
  }

  const autres = corps.fusion
    ? ' Des modifications publiées entre-temps par quelqu’un d’autre ont été gardées : tu les vois maintenant dans le panel.'
    : '';

  const annonce =
    corps.notification === 'envoyee'
      ? ' Le groupe est prévenu sur Discord.'
      : corps.notification === 'echec'
        ? " (La notification Discord n'a pas pu partir.)"
        : '';

  return {
    ok: true,
    message: `Publié${corps.commit?.sha ? ` (${corps.commit.sha})` : ''}.${autres} Vercel redéploie : le site sera à jour d'ici une minute.${annonce}`,
    lien: corps.commit?.url || null,
    contenu: contenuEnLigne
  };
}
