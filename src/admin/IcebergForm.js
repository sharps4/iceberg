import React from 'react';
import { Champ, Texte, Media, Liste, Bouton, DeposeMedias } from './champs';
import {
  nouveauPalier,
  nouvelleImageSurface,
  chainerDegrades,
  problemesIceberg,
  remarques
} from './modeles';
import PalierForm from './PalierForm';

/** Le grand iceberg : la surface, puis ses paliers. */
export default function IcebergForm({ iceberg, onChange, evenements }) {
  const surface = iceberg.surface || {};
  const layers = iceberg.layers || [];

  const majSurface = (cle) => (valeur) =>
    onChange({ ...iceberg, surface: { ...surface, [cle]: valeur } });

  const bloquants = problemesIceberg(iceberg);
  const avertissements = remarques(iceberg);
  const entrees = layers.reduce((n, p) => n + (p.items?.length || 0), 0);

  const chainer = () => {
    const chaine = chainerDegrades({
      from: layers[0]?.from,
      to: layers[layers.length - 1]?.to,
      layers
    });
    onChange({ ...iceberg, layers: chaine.layers });
  };

  return (
    <div className="adm-form">
      <div className="adm-form__entete">
        <div>
          <h3>{surface.title || '(sans titre)'}</h3>
          <p className="adm-form__meta">
            {layers.length} paliers · {entrees} entrées
          </p>
        </div>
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

      <fieldset className="adm-bloc">
        <legend>Surface</legend>

        <div className="adm-grille">
          <Champ label="Titre" aide="Le premier mot passe en gros, le reste en dessous.">
            <Texte valeur={surface.title} onChange={majSurface('title')} />
          </Champ>

          <Champ label="Phrase d'accroche" large>
            <Texte valeur={surface.tagline} onChange={majSurface('tagline')} />
          </Champ>
        </div>

        <fieldset className="adm-bloc">
          <legend>Carrousel du haut ({surface.images?.length || 0})</legend>
          <Liste
            elements={surface.images}
            onChange={majSurface('images')}
            vide="Aucune image : le polaroïd ne s'affichera pas."
            libelleAjout="Ajouter par lien"
            nouvel={nouvelleImageSurface}
            rendu={(image, i, modifier) => (
              <>
                <Champ label="Fichier ou URL" aide="Glisse une image sur ce champ, choisis-la, ou colle un lien.">
                  <Media
                    type="image"
                    valeur={image.src}
                    onChange={(src) => modifier({ ...image, src })}
                  />
                </Champ>
                <Champ label="Légende">
                  <Texte
                    valeur={image.caption}
                    onChange={(caption) => modifier({ ...image, caption })}
                  />
                </Champ>
              </>
            )}
          />
          <DeposeMedias
            onAjout={(src) => majSurface('images')([...(surface.images || []), { ...nouvelleImageSurface(), src }])}
          />
        </fieldset>
      </fieldset>

      <div className="adm-form__actions">
        <Bouton onClick={chainer}>Chaîner les dégradés</Bouton>
        <span className="adm-form__aide">
          Fait se rejoindre le bas d&apos;un palier et le haut du suivant.
        </span>
      </div>

      <fieldset className="adm-bloc adm-bloc--paliers">
        <legend>Paliers</legend>
        <Liste
          elements={layers}
          onChange={(suivants) => onChange({ ...iceberg, layers: suivants })}
          vide="Aucun palier."
          libelleAjout="Ajouter un palier"
          nouvel={() => nouveauPalier(layers.length)}
          rendu={(palier, i, modifier) => (
            <PalierForm
              palier={palier}
              onChange={modifier}
              evenements={evenements}
              rang={i + 1}
            />
          )}
        />
      </fieldset>
    </div>
  );
}
