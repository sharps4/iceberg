import React, { useId } from 'react';
import { assetUrl } from '../utils/media';
import AudioPlayer from '../components/AudioPlayer';

/** Étiquette + aide, autour de n'importe quel champ. */
export function Champ({ label, aide, children, large }) {
  return (
    <label className={`adm-champ${large ? ' adm-champ--large' : ''}`}>
      <span className="adm-champ__label">{label}</span>
      {children}
      {aide && <span className="adm-champ__aide">{aide}</span>}
    </label>
  );
}

export function Texte({ valeur, onChange, placeholder, ...reste }) {
  return (
    <input
      type="text"
      className="adm-input"
      value={valeur ?? ''}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      {...reste}
    />
  );
}

export function Nombre({ valeur, onChange, min = 0, max = 20000 }) {
  return (
    <input
      type="number"
      className="adm-input"
      value={Number.isFinite(valeur) ? valeur : ''}
      min={min}
      max={max}
      onChange={(e) => {
        const n = e.target.value === '' ? '' : Number(e.target.value);
        onChange(n === '' || Number.isNaN(n) ? 0 : n);
      }}
    />
  );
}

export function Zone({ valeur, onChange, placeholder, rows = 4 }) {
  return (
    <textarea
      className="adm-input adm-input--zone"
      rows={rows}
      value={valeur ?? ''}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** Sélecteur de couleur + saisie hexadécimale, les deux synchronisés. */
export function Couleur({ valeur, onChange }) {
  const id = useId();
  const hex = /^#[0-9a-f]{6}$/i.test(valeur || '') ? valeur : '#000000';

  return (
    <span className="adm-couleur">
      <input
        type="color"
        id={id}
        value={hex}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Choisir la couleur"
      />
      <input
        type="text"
        className="adm-input adm-input--hex"
        value={valeur ?? ''}
        placeholder="#7fe3ff"
        onChange={(e) => onChange(e.target.value)}
      />
    </span>
  );
}

/** Champ de chemin média, avec aperçu pour vérifier que le fichier existe. */
export function Media({ type, valeur, onChange, titre }) {
  const url = assetUrl(valeur);

  return (
    <div className="adm-media">
      <Texte
        valeur={valeur}
        onChange={onChange}
        placeholder={type === 'audio' ? 'medias/cri.mp3' : 'medias/photo.jpg'}
      />
      {url && type === 'image' && (
        <div className="adm-media__apercu">
          <img src={url} alt="" />
        </div>
      )}
      {url && type === 'audio' && (
        <div className="adm-media__apercu adm-media__apercu--son">
          <AudioPlayer src={valeur} title={titre || 'Aperçu'} />
        </div>
      )}
    </div>
  );
}

export function Bouton({ children, onClick, variante = 'neutre', type = 'button', ...reste }) {
  return (
    <button type={type} className={`adm-bouton adm-bouton--${variante}`} onClick={onClick} {...reste}>
      {children}
    </button>
  );
}

/**
 * Liste ordonnable : monter, descendre, supprimer, ajouter.
 * `rendu(element, index, modifier)` dessine le contenu d'une ligne.
 */
export function Liste({ elements, onChange, rendu, libelleAjout, nouvel, vide }) {
  const liste = Array.isArray(elements) ? elements : [];

  const modifierA = (index) => (valeur) => {
    const copie = [...liste];
    copie[index] = valeur;
    onChange(copie);
  };

  const deplacer = (index, pas) => {
    const cible = index + pas;
    if (cible < 0 || cible >= liste.length) return;
    const copie = [...liste];
    [copie[index], copie[cible]] = [copie[cible], copie[index]];
    onChange(copie);
  };

  const supprimer = (index) => onChange(liste.filter((_, i) => i !== index));

  return (
    <div className="adm-liste">
      {liste.length === 0 && vide && <p className="adm-vide">{vide}</p>}

      {liste.map((element, index) => (
        <div className="adm-liste__ligne" key={index}>
          <div className="adm-liste__corps">{rendu(element, index, modifierA(index))}</div>
          <div className="adm-liste__outils">
            <Bouton
              onClick={() => deplacer(index, -1)}
              disabled={index === 0}
              aria-label="Monter"
              title="Monter"
            >
              ↑
            </Bouton>
            <Bouton
              onClick={() => deplacer(index, 1)}
              disabled={index === liste.length - 1}
              aria-label="Descendre"
              title="Descendre"
            >
              ↓
            </Bouton>
            <Bouton
              variante="danger"
              onClick={() => supprimer(index)}
              aria-label="Supprimer"
              title="Supprimer"
            >
              ✕
            </Bouton>
          </div>
        </div>
      ))}

      <Bouton variante="ajout" onClick={() => onChange([...liste, nouvel()])}>
        + {libelleAjout}
      </Bouton>
    </div>
  );
}
