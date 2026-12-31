import { NEUTRAL_COLOR, type Owner } from '../domain/players';
import { usePlayers } from '../ui/players';

/** Un filtro de contorno por dueño: agranda la silueta, la pinta y pone la imagen encima. */
export function OutlineFilters() {
  const colors: [Owner, string][] = [
    ...usePlayers().map((player): [Owner, string] => [player.id, player.color]),
    ['neutral', NEUTRAL_COLOR],
  ];
  return colors.map(([owner, color]) => (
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
