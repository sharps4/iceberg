import React, { useCallback, useMemo, useState } from 'react';
import './App.css';
import { layers } from './data/iceberg';
import Hero from './components/Hero';
import DepthGauge from './components/DepthGauge';
import LayerSection from './components/LayerSection';
import Modal from './components/Modal';
import Bubbles from './components/Bubbles';
import useDescent from './hooks/useDescent';
import useReveal from './hooks/useReveal';

export default function App() {
  const [entry, setEntry] = useState(null);
  const { depth, progress, activeIndex } = useDescent(layers);

  const itemCount = useMemo(
    () => layers.reduce((total, layer) => total + layer.items.length, 0),
    []
  );

  // Dépend du nombre d'entrées : une entrée ajoutée aux données est bien
  // observée, au lieu de rester invisible faute d'avoir existé au montage.
  useReveal([itemCount]);

  const maxDepth = useMemo(
    () => layers.reduce((max, layer) => Math.max(max, layer.depth), 0),
    []
  );

  const openEntry = useCallback((item, layer) => setEntry({ item, layer }), []);
  const closeEntry = useCallback(() => setEntry(null), []);

  const dive = useCallback(() => {
    const first = document.getElementById(`palier-${layers[0].id}`);
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const surfaceUp = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="app">
      <div className="app__progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />

      <Bubbles />

      <DepthGauge
        layers={layers}
        depth={depth}
        progress={progress}
        activeIndex={activeIndex}
      />

      <main className="app__main">
        <Hero
          layerCount={layers.length}
          itemCount={itemCount}
          maxDepth={maxDepth}
          onDive={dive}
        />

        {layers.map((layer) => (
          <LayerSection key={layer.id} layer={layer} onSelect={openEntry} />
        ))}

        <footer className="bedrock">
          <div className="bedrock__inner" data-reveal>
            <p className="bedrock__depth">-10 994 m</p>
            <h2 className="bedrock__title">Fond atteint</h2>
            <p className="bedrock__text">
              Il n&apos;y a plus rien en dessous. Enfin, c&apos;est ce qu&apos;on dit.
            </p>
            <button type="button" className="bedrock__up" onClick={surfaceUp}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20V6m0 0l-6 6m6-6l6 6" />
              </svg>
              Remonter à la surface
            </button>
          </div>
        </footer>
      </main>

      <Modal entry={entry} onClose={closeEntry} />
    </div>
  );
}
