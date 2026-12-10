import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './admin.css';
import * as magasinEvenements from '../data/evenementsStore';
import * as magasinIceberg from '../data/icebergStore';
import { verifier, dejaConnecte, deconnecter, motDePasseSession } from './auth';
import { lirePrenom, enregistrerPrenom, PRENOM_MAX } from './auteur';
import publier from './publier';
import { nouvelEvenement, problemes, problemesIceberg } from './modeles';
import { Bouton } from './champs';
import EvenementForm from './EvenementForm';
import IcebergForm from './IcebergForm';

export default function AdminPanel({ onFermer }) {
  const [connecte, setConnecte] = useState(dejaConnecte);
  const [presente, setPresente] = useState(() => Boolean(lirePrenom()));

  if (!connecte) {
    return <Connexion onOuvrir={() => setConnecte(true)} onFermer={onFermer} />;
  }
  // Le prénom est obligatoire : il signe les entrées et les publications.
  if (!presente) {
    return <Presentation onValider={() => setPresente(true)} onFermer={onFermer} />;
  }
  return <Console onFermer={onFermer} onDeconnecter={() => setConnecte(false)} />;
}

function Presentation({ onValider, onFermer }) {
  const [prenom, setPrenom] = useState('');
  const champRef = useRef(null);

  useEffect(() => champRef.current?.focus(), []);

  const soumettre = (event) => {
    event.preventDefault();
    if (!enregistrerPrenom(prenom).trim()) return;
    onValider();
  };

  return (
    <div className="adm adm--porte">
      <form className="adm-porte" onSubmit={soumettre}>
        <h2>Qui es-tu ?</h2>
        <p className="adm-porte__texte">
          Ton prénom signe les entrées que tu ajoutes et tes publications. Il est retenu
          dans ce navigateur.
        </p>

        <input
          ref={champRef}
          className="adm-input"
          value={prenom}
          placeholder="Ton prénom"
          aria-label="Ton prénom"
          maxLength={PRENOM_MAX}
          autoComplete="given-name"
          onChange={(e) => setPrenom(e.target.value)}
        />

        <div className="adm-porte__actions">
          <Bouton type="submit" variante="primaire" disabled={!prenom.trim()}>
            Continuer
          </Bouton>
          <Bouton onClick={onFermer}>Retour au site</Bouton>
        </div>
      </form>
    </div>
  );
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
        <p className="adm-porte__texte">Réservé à ceux qui remplissent l&apos;iceberg.</p>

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
  const [onglet, setOnglet] = useState('iceberg');
  const [message, setMessage] = useState(null);
  // Ce qui est tapé dans l'en-tête. Le prénom enregistré, lui, n'est jamais
  // vide : un champ vidé reprend l'ancien prénom quand on le quitte.
  const [saisiePrenom, setSaisiePrenom] = useState(lirePrenom);

  const iceberg = magasinIceberg.useIceberg();
  const evenements = magasinEvenements.useEvenements();

  const surIceberg = onglet === 'iceberg';
  const fichier = surIceberg ? 'iceberg.json' : 'evenements.json';
  const contenu = surIceberg ? iceberg : evenements;
  const magasin = surIceberg ? magasinIceberg : magasinEvenements;
  const modifie = surIceberg
    ? magasinIceberg.aDesModificationsLocales()
    : magasinEvenements.aDesModificationsLocales();

  const erreursIceberg = useMemo(() => problemesIceberg(iceberg).length, [iceberg]);
  const evenementsCasses = useMemo(
    () => evenements.filter((e) => problemes(e, evenements).length > 0).length,
    [evenements]
  );

  const signaler = useCallback((erreur) => {
    if (erreur) setMessage({ ton: 'erreur', texte: `Enregistrement impossible : ${erreur}` });
  }, []);

  return (
    <div className="adm">
      <header className="adm-tete">
        <div className="adm-tete__titre">
          <h2>Panel d&apos;administration</h2>
          <p>Iceberg de La Manu</p>
        </div>
        <div className="adm-tete__actions">
          <label className={`adm-prenom${saisiePrenom.trim() ? '' : ' est-vide'}`}>
            <span>Ton prénom</span>
            <input
              className="adm-input"
              value={saisiePrenom}
              required
              maxLength={PRENOM_MAX}
              autoComplete="given-name"
              title="Il signe tes nouvelles entrées et tes publications."
              onChange={(e) => {
                setSaisiePrenom(e.target.value);
                if (e.target.value.trim()) enregistrerPrenom(e.target.value);
              }}
              onBlur={() => {
                if (!saisiePrenom.trim()) setSaisiePrenom(lirePrenom());
              }}
            />
          </label>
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

      <div className="adm-onglets" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={surIceberg}
          className={`adm-onglet${surIceberg ? ' est-actif' : ''}`}
          onClick={() => setOnglet('iceberg')}
        >
          Grand iceberg
          {magasinIceberg.aDesModificationsLocales() && (
            <span className="adm-onglet__point" aria-label="modifications non publiées" />
          )}
          {erreursIceberg > 0 && <span className="adm-onglet__casse">!</span>}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={!surIceberg}
          className={`adm-onglet${!surIceberg ? ' est-actif' : ''}`}
          onClick={() => setOnglet('evenements')}
        >
          Événements ({evenements.length})
          {magasinEvenements.aDesModificationsLocales() && (
            <span className="adm-onglet__point" aria-label="modifications non publiées" />
          )}
          {evenementsCasses > 0 && <span className="adm-onglet__casse">!</span>}
        </button>
      </div>

      <Publication
        fichier={fichier}
        contenu={contenu}
        modifie={modifie}
        bloquants={surIceberg ? erreursIceberg : evenementsCasses}
        onReinitialiser={magasin.reinitialiser}
        base={magasin.getBase()}
        onPublie={magasin.apresPublication}
        onImporter={(valeur) => signaler(magasin.set(valeur))}
        message={message}
        setMessage={setMessage}
        attendUneListe={!surIceberg}
      />

      {surIceberg ? (
        <div className="adm-corps adm-corps--simple">
          <IcebergForm
            iceberg={iceberg}
            evenements={evenements}
            onChange={(suivant) => signaler(magasinIceberg.setIceberg(suivant))}
          />
        </div>
      ) : (
        <Evenements evenements={evenements} onSignaler={signaler} onMessage={setMessage} />
      )}
    </div>
  );
}

function Publication({
  fichier,
  contenu,
  modifie,
  bloquants,
  onReinitialiser,
  base,
  onPublie,
  onImporter,
  message,
  setMessage,
  attendUneListe
}) {
  const fichierRef = useRef(null);
  const [dialogue, setDialogue] = useState(false);
  const json = () => `${JSON.stringify(contenu, null, 2)}\n`;

  const exporter = () => {
    const blob = new Blob([json()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = fichier;
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);
    URL.revokeObjectURL(url);
    setMessage({
      ton: 'ok',
      texte: `Fichier téléchargé. Remplace src/data/${fichier} avec, puis pousse : Vercel redéploie tout seul.`
    });
  };

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(json());
      setMessage({ ton: 'ok', texte: `JSON copié. Colle-le dans src/data/${fichier}.` });
    } catch {
      setMessage({ ton: 'erreur', texte: 'Copie refusée par le navigateur. Utilise le téléchargement.' });
    }
  };

  const importer = (event) => {
    const choisi = event.target.files?.[0];
    event.target.value = '';
    if (!choisi) return;

    const lecteur = new FileReader();
    lecteur.onload = () => {
      try {
        const parse = JSON.parse(String(lecteur.result));
        const bonGenre = attendUneListe
          ? Array.isArray(parse)
          : parse && typeof parse === 'object' && !Array.isArray(parse);
        if (!bonGenre) throw new Error(`ce fichier n'a pas la forme d'un ${fichier}`);
        onImporter(parse);
        setMessage({ ton: 'ok', texte: `${fichier} importé.` });
      } catch (erreur) {
        setMessage({ ton: 'erreur', texte: `Import impossible : ${erreur.message}` });
      }
    };
    lecteur.readAsText(choisi);
  };

  const annuler = () => {
    if (!window.confirm(`Annuler les modifications locales de ${fichier} ?`)) return;
    onReinitialiser();
    setMessage({ ton: 'ok', texte: 'Retour aux données publiées.' });
  };

  return (
    <>
      <div className={`adm-etat${modifie ? ' est-modifie' : ''}`}>
        {modifie ? (
          <>
            <strong>Modifications non publiées.</strong> Elles ne vivent que dans ce
            navigateur : personne d&apos;autre ne les voit. « Publier en ligne » n&apos;enverra
            que ce que tu as changé : ce que d&apos;autres publient entre-temps reste en place.
          </>
        ) : (
          <>
            <code>{fichier}</code> — aucune modification locale : tu vois exactement le site
            publié.
          </>
        )}
      </div>

      <div className="adm-barre">
        <Bouton
          variante="primaire"
          onClick={() => setDialogue(true)}
          disabled={!modifie || bloquants > 0}
          title={bloquants > 0 ? 'Corrige les erreurs signalées avant de publier.' : undefined}
        >
          Publier en ligne
        </Bouton>
        <Bouton onClick={exporter}>Exporter {fichier}</Bouton>
        <Bouton onClick={copier}>Copier dans le presse-papier</Bouton>
        <Bouton onClick={() => fichierRef.current?.click()}>Importer</Bouton>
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
          <span>
            {message.texte}
            {message.lien && (
              <>
                {' '}
                <a href={message.lien} target="_blank" rel="noopener noreferrer">
                  voir le commit
                </a>
              </>
            )}
          </span>
          <button type="button" onClick={() => setMessage(null)} aria-label="Fermer le message">
            ✕
          </button>
        </p>
      )}

      {dialogue && (
        <DialoguePublication
          fichier={fichier}
          contenu={contenu}
          base={base}
          onFermer={() => setDialogue(false)}
          onPublie={onPublie}
          onFini={setMessage}
        />
      )}
    </>
  );
}

/**
 * Confirme la publication et redemande le mot de passe. C'est le serveur qui le
 * valide pour de bon : celui du bundle ne fait que masquer l'éditeur.
 */
function DialoguePublication({ fichier, contenu, base, onFermer, onPublie, onFini }) {
  const [motDePasse, setMotDePasse] = useState(motDePasseSession);
  const [note, setNote] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(null);
  const champRef = useRef(null);
  const auteur = lirePrenom();

  useEffect(() => champRef.current?.focus(), []);

  useEffect(() => {
    const surTouche = (e) => {
      if (e.key === 'Escape') onFermer();
    };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, [onFermer]);

  const envoyer = async (event) => {
    event.preventDefault();
    setOccupe(true);
    setErreur(null);

    const resultat = await publier({
      motDePasse,
      fichier,
      contenu,
      base,
      auteur,
      message: note.trim() || `contenu : ${fichier} (${auteur})`
    });

    setOccupe(false);

    if (!resultat.ok) {
      setErreur(resultat.message);
      return;
    }

    if (resultat.contenu) onPublie(resultat.contenu);
    onFini({ ton: 'ok', texte: resultat.message, lien: resultat.lien });
    onFermer();
  };

  return (
    <div className="adm-voile" role="dialog" aria-modal="true" aria-labelledby="pub-titre">
      <form className="adm-dialogue" onSubmit={envoyer}>
        <h3 id="pub-titre">Publier en ligne</h3>
        <p className="adm-dialogue__texte">
          Écrit <code>src/data/{fichier}</code> dans le dépôt. Vercel redéploie
          derrière, et tout le monde voit la nouvelle version.
        </p>
        <p className="adm-dialogue__texte">
          Publié au nom de <strong>{auteur || '?'}</strong>.
        </p>

        <label className="adm-champ">
          <span className="adm-champ__label">Message du commit</span>
          <input
            type="text"
            className="adm-input"
            value={note}
            placeholder={`contenu : ${fichier}`}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <label className="adm-champ">
          <span className="adm-champ__label">Mot de passe</span>
          <input
            ref={champRef}
            type="password"
            className="adm-input"
            value={motDePasse}
            autoComplete="current-password"
            onChange={(e) => {
              setMotDePasse(e.target.value);
              setErreur(null);
            }}
          />
          <span className="adm-champ__aide">Vérifié par le serveur, pas par la page.</span>
        </label>

        {!auteur && (
          <p className="adm-dialogue__erreur">Indique ton prénom en haut du panel avant de publier.</p>
        )}
        {erreur && <p className="adm-dialogue__erreur">{erreur}</p>}

        <div className="adm-dialogue__actions">
          <Bouton type="submit" variante="primaire" disabled={occupe || !motDePasse || !auteur}>
            {occupe ? 'Publication…' : 'Publier'}
          </Bouton>
          <Bouton onClick={onFermer} disabled={occupe}>
            Annuler
          </Bouton>
        </div>
      </form>
    </div>
  );
}

function Evenements({ evenements, onSignaler, onMessage }) {
  // Sélection par indice, pas par identifiant : renommer un événement en cours
  // de saisie ne doit ni remonter le formulaire, ni faire perdre le focus.
  const [indice, setIndice] = useState(0);
  const courant = evenements[indice] || null;

  const enregistrer = (liste, selection) => {
    onSignaler(magasinEvenements.setEvenements(liste));
    if (selection !== undefined) setIndice(selection);
  };

  const creer = () => {
    const neuf = nouvelEvenement(evenements);
    enregistrer([...evenements, neuf], evenements.length);
    onMessage({ ton: 'ok', texte: 'Événement créé. Il apparaît déjà sur le site.' });
  };

  const supprimer = () => {
    const liste = evenements.filter((_, i) => i !== indice);
    enregistrer(liste, Math.max(0, Math.min(indice, liste.length - 1)));
  };

  return (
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
            onChange={(suivant) =>
              enregistrer(evenements.map((e, i) => (i === indice ? suivant : e)))
            }
            onSupprimer={supprimer}
            tous={evenements}
          />
        ) : (
          <p className="adm-vide adm-vide--grand">Aucun événement. Crée-en un pour commencer.</p>
        )}
      </div>
    </div>
  );
}
