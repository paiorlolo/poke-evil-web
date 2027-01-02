import type { CSSProperties } from 'react';

/** El d12 visto de frente: el pentágono de arriba y las caras que lo rodean. */
export function D12({ face, color }: { face: number | string; color?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" style={color ? ({ '--die': color } as CSSProperties) : undefined}>
      <polygon className="die-body" points="50,3 77.6,12 94.7,35.5 94.7,64.5 77.6,88 50,97 22.4,88 5.3,64.5 5.3,35.5 22.4,12" />
      <polygon className="die-face" points="50,24 74.7,42 65.3,71 34.7,71 25.3,42" />
      <path className="die-edges" d="M50 24V3M74.7 42L94.7 35.5M65.3 71L77.6 88M34.7 71L22.4 88M25.3 42L5.3 35.5" />
      <text x="50" y="51">
        {face}
      </text>
    </svg>
  );
}
