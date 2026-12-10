import React, { useCallback, useId, useRef, useState } from 'react';
import { assetUrl } from '../utils/media';
import AudioPlayer from '../components/AudioPlayer';
import { envoyerMedia, estDuGenre } from './envoiMedias';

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

let compteur = 0;

// Ce qui change d'un genre de média à l'autre.
const GENRES = {
  image: {
    accept: 'image/*',
    pasLeBon: 'Ce n’est pas une image.',
    parDefaut: 'Image',
    souris: 'Glisse des images ici',
    tactile: 'Ajouter des photos',
    aide: 'Réduites et envoyées automatiquement'
  },
  audio: {
    accept: 'audio/*,.mp3,.m4a,.ogg,.oga,.opus,.wav,.flac,.webm',
    pasLeBon: 'Ce n’est pas un son.',
    parDefaut: 'Son',
    souris: 'Glisse des sons ici',
    tactile: 'Ajouter des sons',
    aide: 'mp3, m4a, ogg ou wav · 3 Mo au maximum'
  }
};

/**
 * Envoi de fichiers pris sur l'appareil (`genre` « image » ou « audio »).
 * `onSrc(src, fichier)` reçoit le chemin de chaque fichier en ligne
 * (« medias/… »), un par un, dans l'ordre.
 */
function useEnvoiMedias(genre, onSrc) {
  // Toujours la version la plus récente du rappel : l'envoi prend quelques
  // secondes, et l'entrée a pu changer entre-temps (texte tapé, autre fichier).
  const rappel = useRef(onSrc);
  rappel.current = onSrc;
  const [envois, setEnvois] = useState([]);

  const envoyer = useCallback(async (fichiers) => {
    const liste = Array.from(fichiers || []);
    const bons = liste.filter((f) => estDuGenre(f, genre));
    const autres = liste.filter((f) => !estDuGenre(f, genre));
    if (autres.length) {
      compteur += 1;
      const nom = autres.length > 1 ? `${autres.length} fichiers` : autres[0].name;
      setEnvois((e) => [...e, { id: compteur, nom, erreur: GENRES[genre].pasLeBon }]);
    }

    // Un à un : chaque fichier est un commit, et GitHub refuse deux écritures
    // simultanées sur la même branche.
    for (const fichier of bons) {
      compteur += 1;
      const id = compteur;
      setEnvois((e) => [...e, { id, nom: fichier.name || GENRES[genre].parDefaut }]);
      // eslint-disable-next-line no-await-in-loop
      const resultat = await envoyerMedia(fichier, genre);
      if (resultat.ok) {
        setEnvois((e) => e.filter((x) => x.id !== id));
        rappel.current(resultat.src, fichier);
      } else {
        setEnvois((e) => e.map((x) => (x.id === id ? { ...x, erreur: resultat.message } : x)));
      }
    }
  }, [genre]);

  const oublier = useCallback((id) => setEnvois((e) => e.filter((x) => x.id !== id)), []);

  return { envois, envoyer, oublier, enCours: envois.some((e) => !e.erreur) };
}

/** Gestionnaires de glisser-déposer de fichiers, et l'état « survolé ». */
function useDepot(onFichiers) {
  const [survol, setSurvol] = useState(false);
  const profondeur = useRef(0);
  const avecFichiers = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');

  return {
    survol,
    gestionnaires: {
      onDragEnter(e) {
        if (!avecFichiers(e)) return;
        e.preventDefault();
        profondeur.current += 1;
        setSurvol(true);
      },
      onDragOver(e) {
        if (!avecFichiers(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      },
      onDragLeave(e) {
        if (!avecFichiers(e)) return;
        profondeur.current = Math.max(0, profondeur.current - 1);
        if (profondeur.current === 0) setSurvol(false);
      },
      onDrop(e) {
        if (!avecFichiers(e)) return;
        e.preventDefault();
        profondeur.current = 0;
        setSurvol(false);
        onFichiers(e.dataTransfer.files);
      }
    }
  };
}

/** Le sélecteur de fichiers du système, caché derrière nos boutons. */
const ChoixFichiers = React.forwardRef(function ChoixFichiers({ genre, multiple, onFichiers }, ref) {
  return (
    <input
      ref={ref}
      type="file"
      accept={GENRES[genre].accept}
      multiple={multiple}
      hidden
      tabIndex={-1}
      onChange={(e) => {
        onFichiers(e.target.files);
        // Pour pouvoir rechoisir le même fichier juste après.
        e.target.value = '';
      }}
    />
  );
});

function IconeMedia({ genre }) {
  if (genre === 'audio') {
    return (
      <svg className="adm-icone" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 18V6l11-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="17.5" cy="16" r="2.5" />
      </svg>
    );
  }
  return (
    <svg className="adm-icone" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="9" cy="10" r="2" />
      <path d="m4 18 5.5-5.5 3.5 3.5 2.5-2.5L20 18" />
    </svg>
  );
}

function Envois({ envois, oublier }) {
  if (!envois.length) return null;
  return (
    <ul className="adm-envois" aria-live="polite">
      {envois.map((envoi) => (
        <li key={envoi.id} className={`adm-envoi${envoi.erreur ? ' adm-envoi--erreur' : ''}`}>
          {!envoi.erreur && <span className="adm-envoi__roue" aria-hidden="true" />}
          <span className="adm-envoi__nom">{envoi.nom}</span>
          <span className="adm-envoi__etat">{envoi.erreur || 'envoi…'}</span>
          {envoi.erreur && (
            <button
              type="button"
              className="adm-envoi__fermer"
              onClick={() => oublier(envoi.id)}
              aria-label="Fermer ce message"
            >
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Grande zone où glisser une ou plusieurs images (ou sons, avec `genre`
 * « audio »), ou qui ouvre le sélecteur de fichiers (la galerie, sur
 * téléphone). Chaque fichier envoyé est passé à `onAjout(src, fichier)`.
 */
export function DeposeMedias({ genre = 'image', onAjout }) {
  const textes = GENRES[genre];
  const { envois, envoyer, oublier, enCours } = useEnvoiMedias(genre, onAjout);
  const { survol, gestionnaires } = useDepot(envoyer);
  const choix = useRef(null);

  return (
    <div className="adm-depot-bloc">
      <button
        type="button"
        className={`adm-depot${survol ? ' adm-depot--survol' : ''}${enCours ? ' adm-depot--envoi' : ''}`}
        onClick={() => choix.current?.click()}
        {...gestionnaires}
      >
        <IconeMedia genre={genre} />
        <span className="adm-depot__texte">
          <strong className="adm-depot__souris">{textes.souris}</strong>
          <span className="adm-depot__souris"> ou clique pour les choisir</span>
          <strong className="adm-depot__tactile">{textes.tactile}</strong>
        </span>
        <span className="adm-depot__aide">{textes.aide}</span>
      </button>
      <ChoixFichiers ref={choix} genre={genre} multiple onFichiers={envoyer} />
      <Envois envois={envois} oublier={oublier} />
    </div>
  );
}

/**
 * Champ de chemin média, avec aperçu pour vérifier que le fichier existe.
 * On peut aussi glisser un fichier sur le champ, ou le choisir sur
 * l'appareil : il remplace le précédent.
 */
export function Media({ type, valeur, onChange, titre }) {
  const url = assetUrl(valeur);
  const image = type === 'image';
  const genre = image ? 'image' : 'audio';
  const { envois, envoyer, oublier, enCours } = useEnvoiMedias(genre, (src) => onChange(src));
  const { survol, gestionnaires } = useDepot((fichiers) => envoyer(Array.from(fichiers).slice(0, 1)));
  const choix = useRef(null);

  return (
    <div className={`adm-media${survol ? ' adm-media--survol' : ''}`} {...gestionnaires}>
      <div className="adm-media__ligne">
        <Texte
          valeur={valeur}
          onChange={onChange}
          placeholder={type === 'audio' ? 'medias/cri.mp3' : 'medias/photo.jpg'}
        />
        <button
          type="button"
          className="adm-bouton adm-media__choisir"
          onClick={() => choix.current?.click()}
          disabled={enCours}
        >
          <IconeMedia genre={genre} />
          {enCours ? 'Envoi…' : 'Choisir'}
        </button>
        <ChoixFichiers ref={choix} genre={genre} multiple={false} onFichiers={envoyer} />
      </div>
      <Envois envois={envois} oublier={oublier} />
      {url && image && (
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
