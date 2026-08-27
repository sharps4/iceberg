import React from 'react';
import { Champ, Texte, Couleur, Liste, Bouton } from './champs';
import { nouveauPalier, chainerDegrades, problemes, remarques, slug } from './modeles';
import PalierForm from './PalierForm';

export default function EvenementForm({ evenement, onChange, onSupprimer, tous }) {
  const majeur = (cle) => (valeur) => onChange({ ...evenement, [cle]: valeur });

  const bloquants = problemes(evenement, tous);
  const avertissements = remarques(evenement);

  const entrees = (evenement.layers || []).reduce((n, p) => n + (p.items?.length || 0), 0);

  return (
    <div className="adm-form">
      <div className="adm-form__entete">
        <div>
          <h3>{evenement.title || '(sans titre)'}</h3>
          <p className="adm-form__meta">
            {evenement.layers?.length || 0} paliers · {entrees} entrées
          </p>
        </div>
        <Bouton
          variante="danger"
          onClick={() => {
            if (window.confirm(`Supprimer définitivement « ${evenement.title} » ?`)) onSupprimer();
          }}
        >
          Supprimer l&apos;événement
        </Bouton>
      </div>

      {bloquants.length > 0 && (
        <div className="adm-messages adm-messages--erreur">
          <strong>À corriger avant de publier</strong>
          <ul>
            {bloquants.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {avertissements.length > 0 && (
        <div className="adm-messages adm-messages--avert">
          <strong>Ça passera, mais ça se verra</strong>
          <ul>
            {avertissements.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="adm-grille">
        <Champ label="Titre">
          <Texte
            valeur={evenement.title}
            onChange={(title) => {
              // Tant que l'identifiant colle au titre, on le suit.
              const suivait = evenement.id === slug(evenement.title);
              onChange({ ...evenement, title, id: suivait ? slug(title) : evenement.id });
            }}
          />
        </Champ>

        <Champ label="Identifiant" aide="Minuscules, chiffres et tirets. Sert de clé dans iceberg.js.">
          <Texte valeur={evenement.id} onChange={(id) => onChange({ ...evenement, id: slug(id) })} />
        </Champ>

        <Champ label="Date" aide="Texte libre : « Mars 2024 », « Le week-end maudit »…">
          <Texte valeur={evenement.date} onChange={majeur('date')} />
        </Champ>

        <Champ label="Couleur de l'événement">
          <Couleur valeur={evenement.accent} onChange={majeur('accent')} />
        </Champ>

        <Champ label="Accroche" large>
          <Texte valeur={evenement.caption} onChange={majeur('caption')} />
        </Champ>

        <Champ label="Eau — arrivée">
          <Couleur valeur={evenement.from} onChange={majeur('from')} />
        </Champ>

        <Champ label="Eau — fond">
          <Couleur valeur={evenement.to} onChange={majeur('to')} />
        </Champ>
      </div>

      <div className="adm-form__actions">
        <Bouton onClick={() => onChange(chainerDegrades(evenement))}>
          Chaîner les dégradés
        </Bouton>
        <span className="adm-form__aide">
          Fait se rejoindre le bas d&apos;un palier et le haut du suivant.
        </span>
      </div>

      <fieldset className="adm-bloc adm-bloc--paliers">
        <legend>Paliers</legend>
        <Liste
          elements={evenement.layers}
          onChange={majeur('layers')}
          vide="Aucun palier."
          libelleAjout="Ajouter un palier"
          nouvel={() => nouveauPalier(evenement.layers?.length || 0)}
          rendu={(palier, i, modifier) => (
            <PalierForm
              palier={palier}
              onChange={modifier}
              evenements={tous}
              rang={i + 1}
            />
          )}
        />
      </fieldset>
    </div>
  );
}
