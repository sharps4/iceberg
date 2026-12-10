import React, { useEffect, useMemo, useRef, useState } from 'react';
import { rechercher, derniersAjouts, decouper } from '../data/recherche';
import { dateLisible } from '../utils/dates';

export function Loupe() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="loupe">
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </svg>
  );
}

/** « ⌘K » sur Mac, « Ctrl K » ailleurs. */
export function raccourci() {
  const plateforme = typeof navigator === 'undefined' ? '' : navigator.platform || navigator.userAgent;
  return /mac|iphone|ipad/i.test(plateforme) ? '⌘K' : 'Ctrl K';
}

/**
 * La recherche rapide : on tape, les entrées s'affichent, Entrée ouvre la
 * première (ou celle choisie aux flèches). Ouverte par la loupe, Ctrl/⌘ K ou /.
 */
export default function Recherche({ iceberg, evenements, onOuvrir, onFermer }) {
  const [requete, setRequete] = useState('');
  const [actif, setActif] = useState(0);
  const champRef = useRef(null);
  const listeRef = useRef(null);

  const resultats = useMemo(
    () => rechercher(requete, iceberg, evenements),
    [requete, iceberg, evenements]
  );
  const recents = useMemo(() => derniersAjouts(iceberg, evenements), [iceberg, evenements]);
  const vide = !requete.trim();
  const liste = vide ? recents : resultats;

  useEffect(() => {
    const avant = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    champRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      avant?.focus?.();
    };
  }, []);

  // Une nouvelle frappe repart du premier résultat.
  useEffect(() => setActif(0), [requete]);

  // L'option choisie aux flèches reste visible.
  useEffect(() => {
    listeRef.current
      ?.querySelector(`[data-index="${actif}"]`)
      ?.scrollIntoView?.({ block: 'nearest' });
  }, [actif]);

  const surTouche = (event) => {
    if (event.key === 'Escape') {
      // Ne referme que la recherche, pas une fiche ouverte derrière.
      event.stopPropagation();
      onFermer();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActif((i) => Math.min(i + 1, liste.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActif((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter' && liste[actif]) {
      event.preventDefault();
      onOuvrir(liste[actif].item.id);
    }
  };

  return (
    <div className="recherche" onMouseDown={onFermer} role="presentation">
      <div
        className="recherche__panneau"
        role="dialog"
        aria-modal="true"
        aria-label="Rechercher une entrée"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="recherche__champ">
          <Loupe />
          <input
            ref={champRef}
            type="search"
            value={requete}
            placeholder="Chercher une entrée, un nom, un mot…"
            aria-label="Chercher une entrée"
            role="combobox"
            aria-expanded={liste.length > 0}
            aria-controls="recherche-resultats"
            aria-activedescendant={liste[actif] ? `recherche-${actif}` : undefined}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setRequete(event.target.value)}
            onKeyDown={surTouche}
          />
          <button
            type="button"
            className="recherche__echap"
            onClick={onFermer}
            aria-label="Fermer la recherche"
          >
            <span className="recherche__echap-clavier">Échap</span>
            <span className="recherche__echap-tactile">Fermer</span>
          </button>
        </div>

        {vide && recents.length > 0 && <p className="recherche__rubrique">Derniers ajouts</p>}

        {liste.length > 0 ? (
          <ul className="recherche__resultats" id="recherche-resultats" role="listbox" ref={listeRef}>
            {liste.map((resultat, index) => (
              <li
                key={resultat.item.id}
                id={`recherche-${index}`}
                data-index={index}
                role="option"
                aria-selected={index === actif}
                className={`recherche__resultat${index === actif ? ' est-actif' : ''}`}
                style={{ '--accent': resultat.layer.accent || '#7fe3ff', '--i': Math.min(index, 8) }}
                onMouseMove={() => index !== actif && setActif(index)}
                onClick={() => onOuvrir(resultat.item.id)}
              >
                <span className="recherche__titre">
                  {decouper(resultat.item.title, requete).map((morceau, i) =>
                    morceau.trouve ? <mark key={i}>{morceau.texte}</mark> : morceau.texte
                  )}
                </span>
                <span className="recherche__ou">
                  {resultat.ou}
                  {vide && dateLisible(resultat.item.addedAt) && ` · ${dateLisible(resultat.item.addedAt)}`}
                </span>
                <span className="recherche__entree" aria-hidden="true">
                  ↵
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="recherche__vide">
            {vide
              ? 'Tape un mot : un titre, un prénom, une blague…'
              : `Rien trouvé pour « ${requete.trim()} ». Essaie un autre mot.`}
          </p>
        )}

        <p className="recherche__aide" aria-hidden="true">
          <kbd>↑</kbd>
          <kbd>↓</kbd> pour choisir · <kbd>Entrée</kbd> pour ouvrir · <kbd>Échap</kbd> pour fermer
        </p>
      </div>
    </div>
  );
}
