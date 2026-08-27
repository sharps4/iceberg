/**
 * Résout le chemin d'un média.
 *
 *  - URL absolue (https://…, data:, blob:)  -> telle quelle
 *  - chemin déjà résolu par un `import`     -> tel quel
 *  - nom court ('medias/rire.mp3')          -> préfixé par PUBLIC_URL,
 *    c'est-à-dire le dossier `public/` du projet.
 */
export function assetUrl(src) {
  if (typeof src !== 'string' || src === '') return '';
  if (/^(https?:)?\/\//i.test(src) || /^(data|blob):/i.test(src)) return src;
  if (src.startsWith('/') || src.startsWith('.')) return src;
  return `${process.env.PUBLIC_URL || ''}/${src.replace(/^\/+/, '')}`;
}

/** Liens écrits en markdown `[texte](url)` ou collés en clair dans le texte. */
export const LINK_PATTERN =
  /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+)/g;

/** Ce que contient une entrée — sert à afficher les pastilles sur les cartes. */
export function entryFlags(item) {
  const media = Array.isArray(item.media) ? item.media : [];
  return {
    hasEvent: typeof item.event === 'string' && item.event !== '',
    hasImage: media.some((m) => m.type === 'image'),
    hasAudio: media.some((m) => m.type === 'audio'),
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
