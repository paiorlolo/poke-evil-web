/** Los Guardianes: Pokémon Gigamax que custodian los portales de Sagrarios y Templos. No tienen coste de invocación. */
import type { PokemonCard } from './cards';

const guardian = (card: Omit<PokemonCard, 'cost' | 'noCost' | 'guardian' | 'art' | 'magic'>): PokemonCard => ({
  ...card,
  art: `sprites/guardianes/${String(card.dex).padStart(4, '0')}.png`,
  guardian: true,
  cost: {},
  noCost: true,
});

export const GUARDIANS: readonly PokemonCard[] = [
  guardian({
    name: 'Gengar (Gigamax)',
    dex: 94,
    movement: 3,
    reach: { kind: 'magia', range: 2 },
    size: 'grande',
    stats: { atq: 13, vit: 6, atqEsp: 13, defEsp: 3, def: 3, vel: 9 },
    ability: {
      timing: 'Activar Habilidad',
      text: 'De inmediato, se acerca a las escuadras en un rango de 2 espacios y les ataca. Antes del combate, devora una criatura pequeña en la escuadra del jugador.',
      effect: 'Capturado: mantiene su habilidad de devorar criaturas pequeñas.',
    },
    keywords: ['Dócil', 'Raro', 'Audaz'],
  }),
  guardian({
    name: 'Snorlax (Gigamax)',
    dex: 143,
    movement: 2,
    reach: { kind: 'magia', range: 2 },
    size: 'mediano',
    stats: { atq: 13, vit: 10, atqEsp: 23, defEsp: 9, def: 8, vel: 16 },
    ability: {
      timing: 'Activar Habilidad',
      text: 'Si una escuadra se acerca a un rango de 2 espacios, lanza 1d4: 1-2: permanece dormido. 3-4: se despierta para mover y atacar inmediatamente.',
      effect: 'Capturado: sin habilidades.',
    },
    keywords: ['Raro', 'Osado'],
  }),
  guardian({
    name: 'Kingler (Gigamax)',
    dex: 99,
    // Provisorio: la carta no trae el número (`md/OPEN_QUESTIONS.md`).
    movement: 2,
    reach: { kind: 'magia', range: 1 },
    size: 'mediano',
    stats: { atq: 16, vit: 11, atqEsp: 19, defEsp: 11, def: 8, vel: 14 },
    ability: {
      timing: 'Combate',
      text: 'Ataca inmediatamente con ATQ ESP a cualquier escuadra adyacente. Si pierde el combate, un Pokémon enemigo sufre -6 ATQ y -6 VEL de forma permanente.',
      effect: 'Capturado: misma habilidad de combate.',
    },
    keywords: ['Alocado', 'Audaz'],
  }),
  guardian({
    name: 'Centiskorch (Gigamax)',
    dex: 851,
    movement: 3,
    reach: { kind: 'rango', range: 2 },
    size: 'mediano',
    stats: { atq: 9, vit: 9, atqEsp: 22, defEsp: 15, def: 14, vel: 8 },
    ability: {
      timing: 'Activar Habilidad',
      text: 'De inmediato, se acerca a las escuadras en un rango de 2 espacios y les ataca. El ataque empieza con ATQ ESP.',
      effect: 'Capturado: puede atacar a distancia con su cola en un rango de 2 espacios. El ataque a distancia debe empezar con ATQ ESP.',
    },
    keywords: ['Agitado', 'Dócil', 'Fuerte'],
  }),
  guardian({
    name: 'Garbodor (Gigamax)',
    dex: 569,
    movement: 3,
    reach: { kind: 'magia', range: 2 },
    size: 'grande',
    stats: { atq: 10, vit: 18, atqEsp: 13, defEsp: 7, def: 11, vel: 20 },
    ability: {
      timing: 'Activar Habilidad',
      text: 'De inmediato, se acerca a las escuadras en un rango de 2 espacios y les ataca. El ataque empieza con VEL. Si muere, el vencedor recibe 10 Pokeball.',
      effect: 'Capturado: sin habilidades.',
    },
    keywords: ['Dócil', 'Alocado', 'Audaz'],
  }),
];
