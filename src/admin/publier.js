/**
 * Appelle la fonction serverless qui écrit le fichier dans le dépôt.
 * Renvoie toujours `{ ok, message, lien }` — jamais d'exception à attraper
 * côté formulaire.
 */
export default async function publier({ motDePasse, fichier, contenu, message }) {
  let reponse;
  try {
    reponse = await fetch('/api/publier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ motDePasse, fichier, contenu, message })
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

  if (corps.identique) {
    return { ok: true, message: 'Le dépôt contenait déjà exactement ce contenu.' };
  }

  return {
    ok: true,
    message: `Publié${corps.commit?.sha ? ` (${corps.commit.sha})` : ''}. Vercel redéploie : recharge la page dans une minute, ton brouillon local disparaîtra tout seul.`,
    lien: corps.commit?.url || null
  };
}
