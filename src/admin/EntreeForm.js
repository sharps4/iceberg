import React from 'react';
import { Champ, Texte, Zone, Media, Liste, Bouton } from './champs';
import { nouveauMedia, nouveauLien } from './modeles';
import { entryFlags } from '../utils/media';
import { dateLisible } from '../utils/dates';

/** Une entrée : titre, description, images, sons, liens. */
export default function EntreeForm({ entree, onChange, evenements, ouvert, onBascule }) {
  const majeur = (cle) => (valeur) => onChange({ ...entree, [cle]: valeur });
  // Champ vidé : la clé disparaît, plutôt que de garder une valeur vide.
  const facultatif = (cle) => (valeur) => {
    const suivant = { ...entree, [cle]: valeur };
    if (!String(valeur).trim()) delete suivant[cle];
    onChange(suivant);
  };

  const media = Array.isArray(entree.media) ? entree.media : [];
  const images = media.filter((m) => m.type === 'image');
  const sons = media.filter((m) => m.type === 'audio');

  // On garde images et sons séparés dans l'interface, réunis dans la donnée.
  const remplacer = (nouvellesImages, nouveauxSons) =>
    onChange({ ...entree, media: [...nouvellesImages, ...nouveauxSons] });

  const flags = entryFlags(entree);
  const resume = [
    flags.hasEvent && 'iceberg',
    flags.hasImage && `${images.length} image${images.length > 1 ? 's' : ''}`,
    flags.hasAudio && `${sons.length} son${sons.length > 1 ? 's' : ''}`,
    flags.hasLink && 'liens'
  ].filter(Boolean);

  return (
    <div className={`adm-entree${ouvert ? ' est-ouverte' : ''}`}>
      <button type="button" className="adm-entree__tete" onClick={onBascule}>
        <span className="adm-entree__chevron" aria-hidden="true">
          {ouvert ? '▾' : '▸'}
        </span>
        <span className="adm-entree__titre">{entree.title || '(sans titre)'}</span>
        {resume.length > 0 && <span className="adm-entree__resume">{resume.join(' · ')}</span>}
      </button>

      {ouvert && (
        <div className="adm-entree__corps">
          <Champ label="Titre">
            <Texte valeur={entree.title} onChange={majeur('title')} />
          </Champ>

          <Champ
            label="Description"
            large
            aide="Les liens écrits [comme ceci](https://…) ou collés en clair deviennent cliquables."
          >
            <Zone valeur={entree.explanation} onChange={majeur('explanation')} rows={4} />
          </Champ>

          <Champ
            label="Renvoie vers l'iceberg"
            aide="Facultatif : cette entrée devient une porte vers un autre événement."
          >
            <select
              className="adm-input"
              value={entree.event || ''}
              onChange={(e) => {
                const suivant = { ...entree };
                if (e.target.value) suivant.event = e.target.value;
                else delete suivant.event;
                onChange(suivant);
              }}
            >
              <option value="">— aucun —</option>
              {evenements.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </Champ>

          <Champ
            label="Ajouté par"
            aide={
              dateLisible(entree.addedAt)
                ? `Ajoutée le ${dateLisible(entree.addedAt)}, date mise automatiquement.`
                : 'Rempli tout seul avec ton prénom pour les nouvelles entrées.'
            }
          >
            <Texte
              valeur={entree.addedBy}
              onChange={facultatif('addedBy')}
              placeholder="Personne"
              maxLength={40}
            />
          </Champ>

          <fieldset className="adm-bloc">
            <legend>Images</legend>
            <Liste
              elements={images}
              onChange={(suivantes) => remplacer(suivantes, sons)}
              vide="Aucune image."
              libelleAjout="Ajouter une image"
              nouvel={() => nouveauMedia('image')}
              rendu={(image, i, modifier) => (
                <>
                  <Champ label="Fichier ou URL" aide="Un fichier posé dans public/medias/, ou un lien complet.">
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
          </fieldset>

          <fieldset className="adm-bloc">
            <legend>Sons</legend>
            <Liste
              elements={sons}
              onChange={(suivants) => remplacer(images, suivants)}
              vide="Aucun son."
              libelleAjout="Ajouter un son"
              nouvel={() => nouveauMedia('audio')}
              rendu={(son, i, modifier) => (
                <>
                  <Champ label="Fichier ou URL" aide="mp3, ogg, wav ou m4a.">
                    <Media
                      type="audio"
                      valeur={son.src}
                      titre={son.title}
                      onChange={(src) => modifier({ ...son, src })}
                    />
                  </Champ>
                  <Champ label="Titre du son">
                    <Texte valeur={son.title} onChange={(title) => modifier({ ...son, title })} />
                  </Champ>
                </>
              )}
            />
          </fieldset>

          <fieldset className="adm-bloc">
            <legend>Liens en pastille</legend>
            <Liste
              elements={entree.links}
              onChange={(links) => onChange({ ...entree, links })}
              vide="Aucun lien."
              libelleAjout="Ajouter un lien"
              nouvel={nouveauLien}
              rendu={(lien, i, modifier) => (
                <>
                  <Champ label="Texte affiché">
                    <Texte valeur={lien.label} onChange={(label) => modifier({ ...lien, label })} />
                  </Champ>
                  <Champ label="Adresse">
                    <Texte
                      valeur={lien.url}
                      placeholder="https://…"
                      onChange={(url) => modifier({ ...lien, url })}
                    />
                  </Champ>
                  {lien.url && !/^https?:\/\//i.test(lien.url) && (
                    <p className="adm-alerte">L&apos;adresse doit commencer par http:// ou https://</p>
                  )}
                </>
              )}
            />
          </fieldset>

          <div className="adm-entree__pied">
            <Bouton onClick={onBascule}>Replier</Bouton>
          </div>
        </div>
      )}
    </div>
  );
}
