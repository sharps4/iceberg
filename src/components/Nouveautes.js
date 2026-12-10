import React, { useState } from 'react';

/**
 * Bandeau discret en haut de l'écran : « 3 nouveautés depuis ta dernière
 * visite ». « Voir » ouvre la suivante, jusqu'à ce qu'il n'en reste plus.
 */
export default function Nouveautes({ total, restantes, onVoir }) {
  const [masque, setMasque] = useState(false);
  if (masque || total === 0 || restantes === 0) return null;

  const pluriel = (n) => (n > 1 ? 's' : '');
  const texte =
    restantes === total ? (
      <>
        {total} nouveauté{pluriel(total)}
        {/* Masqué sur téléphone, faute de place. */}
        <span className="nouveautes__suite"> depuis ta dernière visite</span>
      </>
    ) : (
      `Encore ${restantes} nouveauté${pluriel(restantes)} à voir`
    );

  return (
    <div className="nouveautes" role="status">
      <span className="nouveautes__point" aria-hidden="true" />
      <span className="nouveautes__texte">{texte}</span>
      <button type="button" className="nouveautes__voir" onClick={onVoir}>
        Voir
      </button>
      <button
        type="button"
        className="nouveautes__masquer"
        onClick={() => setMasque(true)}
        aria-label="Masquer les nouveautés"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 7l10 10M17 7L7 17" />
        </svg>
      </button>
    </div>
  );
}
