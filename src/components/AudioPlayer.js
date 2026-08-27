import React, { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl, formatTime } from '../utils/media';

// Fausse forme d'onde : déterministe, donc identique d'un rendu à l'autre.
const BARS = Array.from({ length: 34 }, (_, i) => {
  const wave = Math.sin(i * 0.9) * 0.5 + Math.sin(i * 2.3) * 0.28;
  return 0.3 + Math.abs(wave) * 0.7;
});

export default function AudioPlayer({ src, title }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [failed, setFailed] = useState(false);

  // Un son détaché du DOM peut continuer à jouer : on coupe à la fermeture.
  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.pause();
      return;
    }

    // Un seul son à la fois sur toute la page.
    document.querySelectorAll('audio').forEach((other) => {
      if (other !== audio) other.pause();
    });

    // Un rejet ici est souvent bénin (lecture interrompue, geste utilisateur
    // refusé) : on garde le lecteur. Seul l'évènement `error` le condamne.
    audio.play().catch(() => setPlaying(false));
  }, [playing]);

  const seek = useCallback(
    (event) => {
      const audio = audioRef.current;
      if (!audio || !duration) return;
      const { left, width } = event.currentTarget.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - left) / width));
      audio.currentTime = ratio * duration;
      setCurrent(audio.currentTime);
    },
    [duration]
  );

  const onKeyDown = useCallback(
    (event) => {
      const audio = audioRef.current;
      if (!audio || !duration) return;
      if (event.key === 'ArrowRight') {
        audio.currentTime = Math.min(duration, audio.currentTime + 5);
      } else if (event.key === 'ArrowLeft') {
        audio.currentTime = Math.max(0, audio.currentTime - 5);
      } else {
        return;
      }
      event.preventDefault();
      setCurrent(audio.currentTime);
    },
    [duration]
  );

  const progress = duration ? current / duration : 0;
  const label = title || 'Extrait sonore';

  if (failed) {
    return (
      <div className="sound sound--dead">
        <span className="sound__title">{label}</span>
        <span className="sound__error">son introuvable</span>
      </div>
    );
  }

  return (
    <div className={`sound${playing ? ' is-playing' : ''}`}>
      <audio
        ref={audioRef}
        src={assetUrl(src)}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onError={() => setFailed(true)}
      >
        <track kind="captions" />
      </audio>

      <button
        type="button"
        className="sound__button"
        onClick={toggle}
        aria-label={playing ? `Mettre en pause : ${label}` : `Écouter : ${label}`}
      >
        {playing ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="7" y="5" width="3.4" height="14" rx="1" />
            <rect x="13.6" y="5" width="3.4" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5.2v13.6a.6.6 0 0 0 .92.5l10.6-6.8a.6.6 0 0 0 0-1L8.92 4.7a.6.6 0 0 0-.92.5Z" />
          </svg>
        )}
      </button>

      <div className="sound__body">
        <span className="sound__title">{label}</span>

        <div
          className="sound__wave"
          role="slider"
          tabIndex={0}
          aria-label={`Progression de : ${label}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          aria-valuetext={`${formatTime(current)} sur ${formatTime(duration)}`}
          onClick={seek}
          onKeyDown={onKeyDown}
        >
          {BARS.map((height, i) => (
            <span
              key={i}
              className={`sound__bar${i / BARS.length < progress ? ' is-played' : ''}`}
              style={{ '--h': height, '--i': i }}
            />
          ))}
        </div>
      </div>

      <span className="sound__time">
        {formatTime(current)} / {formatTime(duration)}
      </span>
    </div>
  );
}
