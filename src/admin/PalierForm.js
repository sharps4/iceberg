import React, { useState } from 'react';
import { Champ, Texte, Nombre, Couleur, Media, Liste } from './champs';
import { nouvelleEntree } from './modeles';
import EntreeForm from './EntreeForm';

export default function PalierForm({ palier, onChange, evenements, rang }) {
  const [ouverte, setOuverte] = useState(null);
  const majeur = (cle) => (valeur) => onChange({ ...palier, [cle]: valeur });

  return (
    <div className="adm-palier">
      <div className="adm-palier__entete">
        <span className="adm-palier__rang" style={{ background: palier.accent }} aria-hidden="true">
          {rang}
        </span>
        <h4>{palier.title || '(palier sans titre)'}</h4>
        <span className="adm-palier__profondeur">
          -{Number(palier.depth || 0).toLocaleString('fr-FR')} m
        </span>
      </div>

      <div className="adm-grille">
        <Champ label="Titre du palier">
          <Texte valeur={palier.title} onChange={majeur('title')} />
        </Champ>

        <Champ label="Identifiant" aide="Unique dans l'événement, sert d'ancre.">
          <Texte valeur={palier.id} onChange={majeur('id')} />
        </Champ>

        <Champ label="Profondeur (m)" aide="Doit augmenter d'un palier au suivant.">
          <Nombre valeur={palier.depth} onChange={majeur('depth')} />
        </Champ>

        <Champ label="Numéro affiché" aide="De 1 à 7. Règle aussi l'obscurité des cartes.">
          <Nombre valeur={palier.level} onChange={majeur('level')} min={1} max={7} />
        </Champ>

        <Champ label="Accroche" large>
          <Texte valeur={palier.caption} onChange={majeur('caption')} />
        </Champ>

        <Champ label="Couleur du palier">
          <Couleur valeur={palier.accent} onChange={majeur('accent')} />
        </Champ>

        <Champ label="Eau — haut">
          <Couleur valeur={palier.from} onChange={majeur('from')} />
        </Champ>

        <Champ label="Eau — bas">
          <Couleur valeur={palier.to} onChange={majeur('to')} />
        </Champ>

        <Champ label="Image du hublot" large aide="Facultatif : sans image, le numéro du palier s'affiche.">
          <Media type="image" valeur={palier.image} onChange={majeur('image')} />
        </Champ>
      </div>

      <fieldset className="adm-bloc">
        <legend>Entrées ({palier.items?.length || 0})</legend>
        <Liste
          elements={palier.items}
          onChange={majeur('items')}
          vide="Aucune entrée."
          libelleAjout="Ajouter une entrée"
          nouvel={nouvelleEntree}
          rendu={(entree, i, modifier) => (
            <EntreeForm
              entree={entree}
              onChange={modifier}
              evenements={evenements}
              ouvert={ouverte === i}
              onBascule={() => setOuverte(ouverte === i ? null : i)}
            />
          )}
        />
      </fieldset>
    </div>
  );
}
