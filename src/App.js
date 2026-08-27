import React, { useCallback, useMemo, useState } from 'react';
import './App.css';
import { useIceberg } from './data/icebergStore';
import { useEvenements, findEvenement } from './data/evenementsStore';
import Hero from './components/Hero';
import DepthGauge from './components/DepthGauge';
import LayerSection from './components/LayerSection';
import EventGrid from './components/EventGrid';
import EventView from './components/EventView';
import DiveOverlay from './components/DiveOverlay';
import Modal from './components/Modal';
import Bubbles from './components/Bubbles';
import useDescent from './hooks/useDescent';
import useReveal from './hooks/useReveal';
import useDive from './hooks/useDive';
import useAdminRoute from './hooks/useAdminRoute';
import AdminPanel from './admin/AdminPanel';

export default function App() {
  const [entry, setEntry] = useState(null);
  const admin = useAdminRoute();
  const { surface, layers } = useIceberg();
  const evenements = useEvenements();
  const { view, phase, target, stageClass, dive, back } = useDive();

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

      <main className={`app__main stage ${stageClass}`} key={view || 'principal'}>
        {evenement ? (
          <EventView evenement={evenement} onSelect={openEntry} onBack={back} />
        ) : (
          <>
            <Hero
              surface={surface}
              layerCount={layers.length}
              itemCount={itemCount}
              maxDepth={maxDepth}
              onDive={goDown}
            />

            {layers.map((layer) => (
              <LayerSection key={layer.id} layer={layer} onSelect={openEntry} />
            ))}

            <EventGrid evenements={evenements} onDive={dive} />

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

      <Modal entry={entry} onClose={closeEntry} onDive={diveTo} />
    </div>
  );
}
