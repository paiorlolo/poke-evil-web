import { NEUTRAL_COLOR, PLAYERS, type Owner } from '../domain/players';

const COLORS: [Owner, string][] = [
  ...PLAYERS.map((player): [Owner, string] => [player.id, player.color]),
  ['neutral', NEUTRAL_COLOR],
];

export const ownerColor = (owner: Owner) => COLORS.find(([id]) => id === owner)?.[1] ?? NEUTRAL_COLOR;

/** Un filtro de contorno por dueño: agranda la silueta, la pinta y pone la imagen encima. */
export function OutlineFilters() {
  return COLORS.map(([owner, color]) => (
    <filter key={owner} id={`outline-${owner}`} colorInterpolationFilters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="grown" />
      <feFlood floodColor={color} />
      <feComposite in2="grown" operator="in" result="outline" />
      <feMerge>
        <feMergeNode in="outline" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  ));
}
