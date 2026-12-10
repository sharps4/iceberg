const crypto = require('crypto');

/** Compare deux secrets en temps constant. */
function memeSecret(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** Appelle l'API GitHub. Renvoie `{ statut, corps, texte }`, sans jamais lever pour un statut HTTP. */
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

module.exports = { githubJson, memeSecret };
