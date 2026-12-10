import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { useIceberg } from './data/icebergStore';
import { useEvenements, findEvenement } from './data/evenementsStore';
import { trouverEntree, idDepuisAncre, entreeAuHasard } from './data/entrees';
import Hero from './components/Hero';
import DepthGauge from './components/DepthGauge';
import LayerSection from './components/LayerSection';
import EventGrid from './components/EventGrid';
import EventView from './components/EventView';
import DiveOverlay from './components/DiveOverlay';
import Modal from './components/Modal';
import Bubbles from './components/Bubbles';
import Nouveautes from './components/Nouveautes';
import Recherche, { Loupe, raccourci } from './components/Recherche';
import useDescent from './hooks/useDescent';
import useReveal from './hooks/useReveal';
import useDive from './hooks/useDive';
import useNouveautes from './hooks/useNouveautes';
import useAdminRoute from './hooks/useAdminRoute';
import AdminPanel from './admin/AdminPanel';

export default function App() {
  const [entry, setEntry] = useState(null);
  const admin = useAdminRoute();
  const iceberg = useIceberg();
  const { surface, layers } = iceberg;
  const evenements = useEvenements();
  const { view, phase, target, stageClass, dive, back } = useDive();
  const nouveautes = useNouveautes(iceberg, evenements);
  // Les entrées ouvertes pendant cette visite.
  const [vues, setVues] = useState(() => new Set());
  const [recherche, setRecherche] = useState(false);

  const evenement = view ? findEvenement(view) : null;
  const activeLayers = evenement ? evenement.layers : layers;

  const { depth, progress, activeIndex } = useDescent(
    activeLayers,
    evenement ? evenement.layers[0].depth : 0
  );

  const itemCount = useMemo(
    () => layers.reduce((total, layer) => total + layer.items.length, 0),
    [layers]
  );
  const maxDepth = useMemo(
    () => layers.reduce((max, layer) => Math.max(max, layer.depth), 0),
    [layers]
  );

  useReveal();

  const openEntry = useCallback((item, layer) => setEntry({ item, layer }), []);
  const closeEntry = useCallback(() => setEntry(null), []);

  // Une plongée lancée depuis une fiche referme d'abord la fiche.
  const diveTo = useCallback(
    (id) => {
      setEntry(null);
      dive(id);
    },
    [dive]
  );

  // Ouvrir une entrée par son id, où qu'elle soit. Si elle vit dans un autre
  // iceberg, on y plonge (ou on remonte) d'abord, puis on l'ouvre à l'arrivée.
  const enAttente = useRef(null);

  const ouvrirParId = useCallback(
    (id) => {
      const trouvee = trouverEntree(id, iceberg, evenements);
      if (!trouvee) return;
      if (trouvee.evenement === view) {
        setEntry({ item: trouvee.item, layer: trouvee.layer });
        return;
      }
      if (phase !== 'idle') return;
      enAttente.current = id;
      setEntry(null);
      if (trouvee.evenement) dive(trouvee.evenement);
      else back();
    },
    [iceberg, evenements, view, phase, dive, back]
  );

  useEffect(() => {
    if (phase !== 'idle' || !enAttente.current) return;
    const id = enAttente.current;
    enAttente.current = null;
    const trouvee = trouverEntree(id, iceberg, evenements);
    if (trouvee && trouvee.evenement === view) {
      setEntry({ item: trouvee.item, layer: trouvee.layer });
    }
  }, [phase, view, iceberg, evenements]);

  // Une adresse en `#entree-…` ouvre la fiche, à l'arrivée comme en cours de route.
  const ouvrirParIdRef = useRef(ouvrirParId);
  useEffect(() => {
    ouvrirParIdRef.current = ouvrirParId;
  }, [ouvrirParId]);

  useEffect(() => {
    const suivreAncre = () => {
      const id = idDepuisAncre(window.location.hash);
      if (id) ouvrirParIdRef.current(id);
    };
    suivreAncre();
    window.addEventListener('hashchange', suivreAncre);
    return () => window.removeEventListener('hashchange', suivreAncre);
  }, []);

  // Et l'adresse suit la fiche ouverte : on peut la copier telle quelle.
  useEffect(() => {
    const id = entry?.item?.id || null;
    if (id) setVues((deja) => (deja.has(id) ? deja : new Set(deja).add(id)));

    const actuel = idDepuisAncre(window.location.hash);
    if (actuel === id || enAttente.current) return;
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', id ? `#${id}` : pathname + search);
  }, [entry]);

  const auHasard = useCallback(() => {
    const tiree = entreeAuHasard(iceberg, evenements, entry?.item?.id);
    if (tiree) ouvrirParId(tiree.item.id);
  }, [iceberg, evenements, entry, ouvrirParId]);

  // Ctrl/⌘ K ou « / » ouvrent la recherche, où qu'on soit sur le site.
  useEffect(() => {
    if (admin.ouvert) return undefined;
    const surTouche = (event) => {
      const saisie = event.target.closest?.('input, textarea, select, [contenteditable="true"]');
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setRecherche((ouverte) => !ouverte);
      } else if (event.key === '/' && !saisie && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setRecherche(true);
      }
    };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, [admin.ouvert]);

  const ouvrirDepuisRecherche = useCallback(
    (id) => {
      setRecherche(false);
      ouvrirParId(id);
    },
    [ouvrirParId]
  );

  const nouveautesAVoir = useMemo(
    () => nouveautes.ordre.filter((id) => !vues.has(id)),
    [nouveautes, vues]
  );

  const goDown = useCallback(() => {
    const premier = layers[0] && document.getElementById(`palier-${layers[0].id}`);
    if (premier) premier.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [layers]);

  const goUp = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Le panel prend tout l'écran : inutile de faire tourner le site derrière.
  if (admin.ouvert) return <AdminPanel onFermer={admin.fermer} />;

  return (
    <div className="app" data-phase={phase}>
      <div
        className="app__progress"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />

      <Bubbles />

      <DepthGauge
        layers={activeLayers}
        depth={depth}
        progress={progress}
        activeIndex={activeIndex}
        originLabel={evenement ? evenement.title : 'Surface'}
      />

      {view && (
        <button
          type="button"
          className="retour"
          onClick={back}
          aria-label="Retour à l'iceberg principal"
          style={{ '--accent': evenement ? evenement.accent : '#7fe3ff' }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7l7 7" />
          </svg>
          <span className="retour__text">Retour à l&apos;iceberg</span>
        </button>
      )}

      <button
        type="button"
        className="recherche-bouton"
        onClick={() => setRecherche(true)}
        aria-label={`Rechercher une entrée (${raccourci()})`}
      >
        <Loupe />
        <span className="recherche-bouton__texte">Rechercher</span>
        <kbd className="recherche-bouton__touche">{raccourci()}</kbd>
      </button>

      <main className={`app__main stage ${stageClass}`} key={view || 'principal'}>
        {evenement ? (
          <EventView
            evenement={evenement}
            onSelect={openEntry}
            onBack={back}
            nouvelles={nouveautes.entrees}
          />
        ) : (
          <>
            <Hero
              surface={surface}
              layerCount={layers.length}
              itemCount={itemCount}
              maxDepth={maxDepth}
              onDive={goDown}
              onHasard={auHasard}
            />

            {layers.map((layer) => (
              <LayerSection
                key={layer.id}
                layer={layer}
                onSelect={openEntry}
                nouvelles={nouveautes.entrees}
              />
            ))}

            <EventGrid
              evenements={evenements}
              onDive={dive}
              nouveaux={nouveautes.evenements}
              nouvellesParEvenement={nouveautes.parEvenement}
            />

            <footer className="bedrock">
              <div className="bedrock__inner" data-reveal>
                <p className="bedrock__depth">-{maxDepth.toLocaleString('fr-FR')} m</p>
                <h2 className="bedrock__title">Fond atteint</h2>
                <p className="bedrock__text">
                  Il n&apos;y a plus rien en dessous. Enfin, c&apos;est ce qu&apos;on dit.
                </p>
                <button type="button" className="bedrock__up" onClick={goUp}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 20V6m0 0l-6 6m6-6l6 6" />
                  </svg>
                  Remonter à la surface
                </button>
              </div>
            </footer>
          </>
        )}
      </main>

      <DiveOverlay phase={phase} event={target} />

      <Nouveautes
        total={nouveautes.ordre.length}
        restantes={nouveautesAVoir.length}
        onVoir={() => nouveautesAVoir.length && ouvrirParId(nouveautesAVoir[0])}
      />

      <Modal entry={entry} onClose={closeEntry} onDive={diveTo} onHasard={auHasard} />

      {recherche && (
        <Recherche
          iceberg={iceberg}
          evenements={evenements}
          onOuvrir={ouvrirDepuisRecherche}
          onFermer={() => setRecherche(false)}
        />
      )}
    </div>
  );
}
