import React from 'react';
import { LINK_PATTERN } from '../utils/media';

/**
 * Rend un texte en transformant les liens en `<a>`.
 * Deux écritures acceptées dans les données :
 *   "va voir [la vidéo](https://youtu.be/xxx)"
 *   "va voir https://youtu.be/xxx"
 * Seuls http(s) sont reconnus : pas de `javascript:` possible.
 * Les retours à la ligne sont gardés (voir `white-space` dans App.css) ;
 * ceux du début et de la fin, souvent tapés par erreur, sont retirés.
 */
export default function RichText({ text: brut, className }) {
  const text = typeof brut === 'string' ? brut.trim() : '';
  if (!text) return null;

  const nodes = [];
  const pattern = new RegExp(LINK_PATTERN.source, 'g');
  let lastIndex = 0;
  let match = pattern.exec(text);
  let key = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const [raw, label, markdownUrl, bareUrl] = match;
    const url = markdownUrl || bareUrl;

    nodes.push(
      <a
        key={`lien-${key}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="lien"
      >
        {label || prettyUrl(bareUrl)}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 17L17 7M17 7H9m8 0v8" />
        </svg>
      </a>
    );

    key += 1;
    lastIndex = match.index + raw.length;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <p className={className}>{nodes}</p>;
}

function prettyUrl(url) {
  try {
    const { hostname, pathname } = new URL(url);
    const host = hostname.replace(/^www\./, '');
    return pathname.length > 1 ? `${host}${pathname.slice(0, 24)}…` : host;
  } catch {
    return url;
  }
}
