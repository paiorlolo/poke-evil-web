import { useState } from 'react';

/** El icono tiene arte de terceros (`public/card-icons/`, fuera de git): solo se pide en desarrollo. */
const LOCAL_ICON = import.meta.env.DEV;
/** La imagen trae margen: el dibujo ocupa unos dos tercios de este lado. */
const SIDE = 26;

/** El original es blanco sobre negro: la claridad pasa a ser la opacidad y se le agrega un borde rojo. */
export function CombatFilter() {
  return (
    <filter id="combat-outline" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1 0 0 0 0" result="white" />
      <feMorphology in="white" operator="dilate" radius="1.3" result="grown" />
      <feFlood floodColor="#b3261e" />
      <feComposite in2="grown" operator="in" result="outline" />
      <feMerge>
        <feMergeNode in="outline" />
        <feMergeNode in="white" />
      </feMerge>
    </filter>
  );
}

/** Marca de combate, entre los dos que se enfrentan. */
export function Combat({ x, y }: { x: number; y: number }) {
  const [missing, setMissing] = useState(false);

  return (
    <g className="combat" role="img" aria-label="Combate">
      {LOCAL_ICON && !missing ? (
        <image
          href={`${import.meta.env.BASE_URL}card-icons/combat.png`}
          x={x - SIDE / 2}
          y={y - SIDE / 2}
          width={SIDE}
          height={SIDE}
          filter="url(#combat-outline)"
          onError={() => setMissing(true)}
        />
      ) : (
        <text x={x} y={y + 5}>
          ⚔
        </text>
      )}
    </g>
  );
}
