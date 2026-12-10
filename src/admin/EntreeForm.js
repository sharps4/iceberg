import React from 'react';
import { Champ, Texte, Zone, Media, Liste, Bouton, DeposeMedias } from './champs';
import { titreDepuisNom } from './envoiMedias';
import { nouveauMedia, nouveauLien } from './modeles';
import { entryFlags } from '../utils/media';
import { dateLisible } from '../utils/dates';

/** Une entrée : titre, description, images, sons, liens. */
export default function EntreeForm({ entree, onChange, evenements, ouvert, onBascule }) {
  const majeur = (cle) => (valeur) => onChange({ ...entree, [cle]: valeur });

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

          {/* Rien à remplir : le prénom (en haut à droite) et la date sont mis
              tout seuls, au plus tard à la publication. */}
          {(entree.addedBy || dateLisible(entree.addedAt)) && (
            <p className="adm-champ__aide adm-entree__signature">
              Ajoutée
              {entree.addedBy && (
                <>
                  {' par '}
                  <strong>{entree.addedBy}</strong>
                </>
              )}
              {dateLisible(entree.addedAt) && ` le ${dateLisible(entree.addedAt)}`}
            </p>
          )}

          <fieldset className="adm-bloc">
            <legend>Images</legend>
            <Liste
              elements={images}
              onChange={(suivantes) => remplacer(suivantes, sons)}
              vide="Aucune image."
              libelleAjout="Ajouter par lien"
              nouvel={() => nouveauMedia('image')}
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
            <DeposeMedias onAjout={(src) => remplacer([...images, { ...nouveauMedia('image'), src }], sons)} />
          </fieldset>

          <fieldset className="adm-bloc">
            <legend>Sons</legend>
            <Liste
              elements={sons}
              onChange={(suivants) => remplacer(images, suivants)}
              vide="Aucun son."
              libelleAjout="Ajouter par lien"
              nouvel={() => nouveauMedia('audio')}
              rendu={(son, i, modifier) => (
                <>
                  <Champ label="Fichier ou URL" aide="Glisse un son sur ce champ, choisis-le, ou colle un lien.">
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
            <DeposeMedias
              genre="audio"
              onAjout={(src, fichier) =>
                remplacer(images, [...sons, { ...nouveauMedia('audio'), src, title: titreDepuisNom(fichier?.name) }])
              }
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
