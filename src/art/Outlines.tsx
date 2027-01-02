import { GUARDIAN_COLOR, NEUTRAL_COLOR, type Owner } from '../domain/players';
import { usePlayers } from '../ui/players';

export const outlineId = (owner: Owner | 'guardian', done = false) => `outline-${owner}${done ? '-done' : ''}`;

/** Un filtro de contorno por dueño: agranda la silueta, la pinta y pone la imagen encima. */
export function OutlineFilters() {
  const colors: [Owner | 'guardian', string][] = [
    ['guardian', GUARDIAN_COLOR],
    ...usePlayers().map((player): [Owner, string] => [player.id, player.color]),
    ['neutral', NEUTRAL_COLOR],
  ];
  // La variante `-done` deja en gris la ilustración y conserva el contorno del dueño.
  return colors.flatMap(([owner, color]) => [false, true].map((done) => (
    <filter key={`${owner}-${done}`} id={outlineId(owner, done)} colorInterpolationFilters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="grown" />
      <feFlood floodColor={color} />
      <feComposite in2="grown" operator="in" result="outline" />
      {done && <feColorMatrix in="SourceGraphic" type="saturate" values="0" result="gray" />}
      <feMerge>
        <feMergeNode in="outline" />
        <feMergeNode in={done ? 'gray' : 'SourceGraphic'} />
      </feMerge>
    </filter>
  )));
}
