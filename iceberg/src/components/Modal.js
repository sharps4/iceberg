import React, { useEffect, useRef } from 'react';

export default function Modal({ entry, onClose }) {
  const closeRef = useRef(null);
  const previouslyFocused = useRef(null);

  useEffect(() => {
    if (!entry) return undefined;

    previouslyFocused.current = document.activeElement;
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused.current?.focus?.();
    };
  }, [entry, onClose]);

  if (!entry) return null;

  const { item, layer } = entry;

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-titre"
      onClick={onClose}
      style={{ '--accent': layer.accent }}
    >
      <div className="modal__panel" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="modal__close"
          onClick={onClose}
          ref={closeRef}
          aria-label="Fermer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <p className="modal__breadcrumb">
          <span className="modal__badge">{layer.title}</span>
          <span className="modal__depth">-{layer.depth.toLocaleString('fr-FR')} m</span>
        </p>

        <h3 className="modal__title" id="modal-titre">
          {item.title}
        </h3>

        <p className="modal__text">{item.explanation}</p>

        <div className="modal__footer">
          <img src={layer.image} alt="" className="modal__thumb" />
          <span>Archives de La Manu</span>
        </div>
      </div>
    </div>
  );
}
