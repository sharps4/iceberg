import React, { useId } from 'react';

/**
 * Silhouette d'iceberg immergé, teintée par la couleur de l'événement.
 * Sert à la fois de vignette dans la liste et de repère pendant la plongée.
 */
export default function MiniBerg({ accent = '#7fe3ff', className = '' }) {
  const id = useId().replace(/:/g, '');

  return (
    <svg
      className={`miniberg ${className}`}
      viewBox="0 0 240 300"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`tip-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>

      <path
        fill={`url(#body-${id})`}
        d="M64 118 L38 168 L60 184 L42 236 L86 300 L166 300 L196 244 L178 190 L200 162 L172 118 Z"
      />
      <path fill={`url(#tip-${id})`} d="M120 34 L74 118 L172 118 Z" />
      <path fill="#ffffff" fillOpacity="0.5" d="M120 34 L120 118 L74 118 Z" />
    </svg>
  );
}
