import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './admin.css';
import {
  useEvenements,
  setEvenements,
  reinitialiser,
  aDesModificationsLocales
} from '../data/evenementsStore';
import { verifier, dejaConnecte, deconnecter } from './auth';
import { nouvelEvenement, problemes } from './modeles';
import { Bouton } from './champs';
import EvenementForm from './EvenementForm';

export default function AdminPanel({ onFermer }) {
  const [connecte, setConnecte] = useState(dejaConnecte);

  if (!connecte) {
    return <Connexion onOuvrir={() => setConnecte(true)} onFermer={onFermer} />;
  }
  return <Console onFermer={onFermer} onDeconnecter={() => setConnecte(false)} />;
}

function Connexion({ onOuvrir, onFermer }) {
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState(null);
  const [occupe, setOccupe] = useState(false);
  const champRef = useRef(null);

  useEffect(() => champRef.current?.focus(), []);

  const soumettre = async (event) => {
    event.preventDefault();
    setOccupe(true);
    const message = await verifier(motDePasse);
    setOccupe(false);
    if (message) {
      setErreur(message);
      setMotDePasse('');
      champRef.current?.focus();
      return;
    }
    onOuvrir();
  };

  return (
    <div className="adm adm--porte">
      <form className="adm-porte" onSubmit={soumettre}>
        <h2>Panel d&apos;administration</h2>
        <p className="adm-porte__texte">
          Réservé à ceux qui remplissent l&apos;iceberg.
        </p>

        <input
          ref={champRef}
          type="password"
          className="adm-input"
          value={motDePasse}
          placeholder="Mot de passe"
          autoComplete="current-password"
          onChange={(e) => {
            setMotDePasse(e.target.value);
            setErreur(null);
          }}
        />

        {erreur && <p className="adm-porte__erreur">{erreur}</p>}

        <div className="adm-porte__actions">
          <Bouton type="submit" variante="primaire" disabled={occupe || !motDePasse}>
            {occupe ? 'Vérification…' : 'Entrer'}
          </Bouton>
          <Bouton onClick={onFermer}>Retour au site</Bouton>
        </div>
      </form>
    </div>
  );
}

function Console({ onFermer, onDeconnecter }) {
  const evenements = useEvenements();
  // Sélection par indice, pas par identifiant : renommer un événement en cours
  // de saisie ne doit ni remonter le formulaire, ni faire perdre le focus.
  const [indice, setIndice] = useState(0);
  const [message, setMessage] = useState(null);
  const fichierRef = useRef(null);

  const courant = evenements[indice] || null;

  const modifie = aDesModificationsLocales();
  const invalides = useMemo(
    () => evenements.filter((e) => problemes(e, evenements).length > 0).length,
    [evenements]
  );

  const enregistrer = useCallback((liste, selection) => {
    const erreur = setEvenements(liste);
    if (erreur) setMessage({ ton: 'erreur', texte: `Enregistrement impossible : ${erreur}` });
    if (selection !== undefined) setIndice(selection);
  }, []);

  const majEvenement = (suivant) => {
    enregistrer(evenements.map((e, i) => (i === indice ? suivant : e)));
  };

  const creer = () => {
    const neuf = nouvelEvenement(evenements);
    enregistrer([...evenements, neuf], evenements.length);
    setMessage({ ton: 'ok', texte: 'Événement créé. Il apparaît déjà sur le site.' });
  };

  const supprimer = () => {
    const liste = evenements.filter((_, i) => i !== indice);
    enregistrer(liste, Math.max(0, Math.min(indice, liste.length - 1)));
  };

  const exporter = () => {
    const json = `${JSON.stringify(evenements, null, 2)}\n`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'evenements.json';
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    URL.revokeObjectURL(url);
    setMessage({
      ton: 'ok',
      texte: 'Fichier téléchargé. Remplace src/data/evenements.json avec, puis pousse le dépôt.'
    });
  };

  const copier = async () => {
    const json = `${JSON.stringify(evenements, null, 2)}\n`;
    try {
      await navigator.clipboard.writeText(json);
      setMessage({ ton: 'ok', texte: 'JSON copié. Colle-le dans src/data/evenements.json.' });
    } catch {
      setMessage({ ton: 'erreur', texte: 'Copie refusée par le navigateur. Utilise le téléchargement.' });
    }
  };

  const importer = (event) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;

    const lecteur = new FileReader();
    lecteur.onload = () => {
      try {
        const parse = JSON.parse(String(lecteur.result));
        if (!Array.isArray(parse)) throw new Error('le fichier ne contient pas une liste');
        enregistrer(parse, 0);
        setMessage({ ton: 'ok', texte: `${parse.length} événements importés.` });
      } catch (erreur) {
        setMessage({ ton: 'erreur', texte: `Import impossible : ${erreur.message}` });
      }
    };
    lecteur.readAsText(fichier);
  };

  const annuler = () => {
    if (!window.confirm('Annuler toutes les modifications locales et revenir au site publié ?')) return;
    reinitialiser();
    setMessage({ ton: 'ok', texte: 'Retour aux données publiées.' });
  };

  return (
    <div className="adm">
      <header className="adm-tete">
        <div className="adm-tete__titre">
          <h2>Panel d&apos;administration</h2>
          <p>Icebergs d&apos;événement</p>
        </div>
        <div className="adm-tete__actions">
          <Bouton onClick={onFermer}>Voir le site</Bouton>
          <Bouton
            onClick={() => {
              deconnecter();
              onDeconnecter();
            }}
          >
            Se déconnecter
          </Bouton>
        </div>
      </header>

      <div className={`adm-etat${modifie ? ' est-modifie' : ''}`}>
        {modifie ? (
          <>
            <strong>Modifications non publiées.</strong> Elles ne vivent que dans ce
            navigateur : personne d&apos;autre ne les voit. Pour publier, exporte le JSON et
            remplace <code>src/data/evenements.json</code> dans le dépôt.
            {invalides > 0 && (
              <span className="adm-etat__alerte">
                {' '}
                {invalides} événement{invalides > 1 ? 's ont' : ' a'} des erreurs à corriger.
              </span>
            )}
          </>
        ) : (
          <>Aucune modification locale : tu vois exactement le site publié.</>
        )}
      </div>

      <div className="adm-barre">
        <Bouton variante="primaire" onClick={exporter}>
          Exporter le JSON
        </Bouton>
        <Bouton onClick={copier}>Copier dans le presse-papier</Bouton>
        <Bouton onClick={() => fichierRef.current?.click()}>Importer un JSON</Bouton>
        <input
          ref={fichierRef}
          type="file"
          accept="application/json,.json"
          onChange={importer}
          hidden
        />
        <Bouton variante="danger" onClick={annuler} disabled={!modifie}>
          Tout annuler
        </Bouton>
      </div>

      {message && (
        <p className={`adm-message adm-message--${message.ton}`} role="status">
          {message.texte}
          <button type="button" onClick={() => setMessage(null)} aria-label="Fermer le message">
            ✕
          </button>
        </p>
      )}

      <div className="adm-corps">
        <nav className="adm-liste-evts" aria-label="Événements">
          {evenements.map((evenement, i) => {
            const casse = problemes(evenement, evenements).length > 0;
            return (
              <button
                key={`${evenement.id}-${i}`}
                type="button"
                className={`adm-evt${i === indice ? ' est-choisi' : ''}`}
                style={{ '--accent': evenement.accent }}
                onClick={() => setIndice(i)}
              >
                <span className="adm-evt__pastille" aria-hidden="true" />
                <span className="adm-evt__nom">{evenement.title || '(sans titre)'}</span>
                <span className="adm-evt__meta">
                  {evenement.layers?.length || 0} paliers
                  {casse && <span className="adm-evt__casse"> · à corriger</span>}
                </span>
              </button>
            );
          })}

          <Bouton variante="ajout" onClick={creer}>
            + Nouvel événement
          </Bouton>
        </nav>

        <div className="adm-detail">
          {courant ? (
            <EvenementForm
              key={indice}
              evenement={courant}
              onChange={majEvenement}
              onSupprimer={supprimer}
              tous={evenements}
            />
          ) : (
            <p className="adm-vide adm-vide--grand">
              Aucun événement. Crée-en un pour commencer.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
