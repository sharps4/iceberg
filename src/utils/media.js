// Images envoyées depuis le panel pendant cette visite : le site ne les sert
// qu'après son redéploiement, d'ici là on montre la copie locale.
const apercus = new Map();

export function retenirApercu(src, url) {
  if (typeof src === 'string' && src && typeof url === 'string' && url) apercus.set(src, url);
}

/**
 * Résout le chemin d'un média.
 *
 *  - image envoyée depuis le panel           -> sa copie locale
 *  - URL absolue (https://…, data:, blob:)  -> telle quelle
 *  - chemin déjà résolu par un `import`     -> tel quel
 *  - nom court ('medias/rire.mp3')          -> préfixé par PUBLIC_URL,
 *    c'est-à-dire le dossier `public/` du projet.
 */
export function assetUrl(src) {
  if (typeof src !== 'string' || src === '') return '';
  if (apercus.has(src)) return apercus.get(src);
  if (/^(https?:)?\/\//i.test(src) || /^(data|blob):/i.test(src)) return src;
  if (src.startsWith('/') || src.startsWith('.')) return src;
  return `${process.env.PUBLIC_URL || ''}/${src.replace(/^\/+/, '')}`;
}

/** Liens écrits en markdown `[texte](url)` ou collés en clair dans le texte. */
export const LINK_PATTERN =
  /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/g;

/**
 * Les images (ou les sons) d'une entrée qui ont vraiment un fichier : une
 * ligne ajoutée dans le panel puis laissée vide ne s'affiche pas.
 */
export function mediasDe(item, type) {
  const media = Array.isArray(item?.media) ? item.media : [];
  return media.filter((m) => m?.type === type && typeof m.src === 'string' && m.src.trim() !== '');
}

/** Ce que contient une entrée — sert à afficher les pastilles sur les cartes. */
export function entryFlags(item) {
  return {
    hasEvent: typeof item.event === 'string' && item.event !== '',
    hasImage: mediasDe(item, 'image').length > 0,
    hasAudio: mediasDe(item, 'audio').length > 0,
    hasLink:
      (Array.isArray(item.links) && item.links.length > 0) ||
      new RegExp(LINK_PATTERN.source).test(item.explanation || '')
  };
}

/** 83.4 -> "1:23" */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
