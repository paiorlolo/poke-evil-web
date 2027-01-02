import { perDeck, type Deck, type PokemonCard, type Size, type Stat } from './cards';
import { POKEBALL_CARDS } from './pokeballCards';

/**
 * El mazo Pokeball es el real (`pokeballCards.ts`). Los otros tres son de relleno para probar: solo el nombre, el
 * número y el tamaño están elegidos a mano; el resto sale de una fórmula sobre el número y no es ninguna regla.
 */
type Row = readonly [name: string, dex: number, size: Size, keywords: string];

type TestDeck = Exclude<Deck, 'pokeball'>;

const ROWS: Record<TestDeck, readonly Row[]> = {
  superball: [
    ['Ivysaur', 2, 'mediano', 'Planta Veneno'], ['Charmeleon', 5, 'mediano', 'Fuego'],
    ['Wartortle', 8, 'mediano', 'Agua'],
    ['Pikachu', 25, 'chico', 'Eléctrico'], ['Nidorina', 30, 'mediano', 'Veneno'],
    ['Clefairy', 35, 'chico', 'Hada'], ['Vulpix', 37, 'chico', 'Fuego'],
    ['Jigglypuff', 39, 'chico', 'Hada Canto'], ['Venomoth', 49, 'mediano', 'Bicho Volador'],
    ['Growlithe', 58, 'chico', 'Fuego'], ['Kadabra', 64, 'mediano', 'Psíquico Alegre'],
    ['Ponyta', 77, 'mediano', 'Fuego'],
    ['Haunter', 93, 'mediano', 'Tímido Gas'], ['Drowzee', 96, 'mediano', 'Psíquico'],
    ['Voltorb', 100, 'infimo', 'Eléctrico'],
    ['Staryu', 120, 'chico', 'Agua'], ['Dratini', 147, 'chico', 'Dragón Serpiente'],
  ],
  ultraball: [
    ['Venusaur', 3, 'grande', 'Planta Veneno'], ['Butterfree', 12, 'mediano', 'Bicho Volador'],
    ['Arbok', 24, 'mediano', 'Veneno Serpiente'], ['Sandslash', 28, 'mediano', 'Tierra'],
    ['Ninetales', 38, 'mediano', 'Fuego'],
    ['Primeape', 57, 'mediano', 'Luchador'],
    ['Alakazam', 65, 'mediano', 'Psíquico Alegre'], ['Machamp', 68, 'grande', 'Luchador Alegre'],
    ['Golem', 76, 'grande', 'Roca'], ['Slowbro', 80, 'mediano', 'Agua Psíquico'],
    ['Gengar', 94, 'mediano', 'Tímido'], ['Hypno', 97, 'mediano', 'Psíquico'],
    ['Rhydon', 112, 'grande', 'Tierra Roca'], ['Kangaskhan', 115, 'grande', 'Normal'],
    ['Electabuzz', 125, 'mediano', 'Eléctrico'],
    ['Pinsir', 127, 'mediano', 'Bicho'], ['Dragonair', 148, 'mediano', 'Dragón Serpiente'],
  ],
  masterball: [
    ['Blastoise', 9, 'grande', 'Agua'],
    ['Gyarados', 130, 'grande', 'Agua Volador'], ['Lapras', 131, 'grande', 'Agua Hielo'],
    ['Snorlax', 143, 'grande', 'Normal'], ['Articuno', 144, 'grande', 'Legendario Hielo'],
    ['Zapdos', 145, 'grande', 'Legendario Eléctrico'], ['Moltres', 146, 'grande', 'Legendario Fuego'],
    ['Mewtwo', 150, 'grande', 'Legendario Psíquico'], ['Raikou', 243, 'grande', 'Legendario Eléctrico'],
    ['Entei', 244, 'grande', 'Legendario Fuego'], ['Suicune', 245, 'grande', 'Legendario Agua'],
    ['Lugia', 249, 'grande', 'Legendario Volador'], ['Celebi', 251, 'infimo', 'Legendario Planta'],
    ['Tyranitar', 248, 'grande', 'Roca Siniestro'],
    ['Aerodactyl', 142, 'grande', 'Roca Volador'], ['Porygon', 137, 'chico', 'Normal Artificial'],
    ['Ditto', 132, 'infimo', 'Normal'], ['Jirachi', 385, 'infimo', 'Legendario Acero'],
  ],
};

const COSTS: Record<TestDeck, readonly PokemonCard['cost'][]> = {
  superball: [{ superball: 1 }, { superball: 2 }, { pokeball: 1, superball: 1 }],
  ultraball: [{ ultraball: 2 }, { pokeball: 1, ultraball: 2 }, { superball: 1, ultraball: 2 }],
  masterball: [{ pokeball: 2, superball: 2, ultraball: 2 }, { pokeball: 3, superball: 2, ultraball: 3 }],
};

/** Los mazos más caros pegan más fuerte. */
const STAT_BASE: Record<TestDeck, number> = { superball: 2, ultraball: 3, masterball: 4 };

const ABILITIES: readonly PokemonCard['ability'][] = [
  { timing: 'Permanente', text: 'Puede pasar sobre lagos al moverse.' },
  { timing: 'Invocación', text: 'Puede moverse a cualquier túnel a 3 hexágonos o menos.' },
  { timing: 'Combate', text: 'Gana fuerza contra un Pokémon de mayor tamaño.', effect: '+2 ATQ.' },
  { timing: 'Combate', text: 'Ataca primero aunque tenga menos VEL.' },
  { timing: 'Permanente', text: 'Al excavar, deja un túnel también detrás de sí.', effect: '+1 DEF.' },
];

function build(deck: TestDeck, [name, dex, size, keywords]: Row): PokemonCard {
  const stat = (step: number) => STAT_BASE[deck] + ((dex * step) % 4);
  const stats: Record<Stat, number> = {
    atq: stat(1), vit: stat(3), defEsp: stat(5), vel: stat(7), def: stat(11), atqEsp: stat(13),
  };
  return {
    deck,
    name,
    dex,
    size,
    stats,
    movement: 2 + (dex % 4),
    ...(dex % 3 !== 0 && { items: 1 + (dex % 2) }),
    ...(dex % 4 === 0 && { uses: 1 }),
    ...(dex % 5 === 0 && { reach: { kind: dex % 2 ? ('magia' as const) : ('rango' as const), range: 2 + (dex % 3) } }),
    ...(dex % 7 < 2 && { magic: true }),
    ...(dex % 6 < 2 && { dig: 1 + (dex % 4) }),
    ability: ABILITIES[dex % ABILITIES.length]!,
    cost: COSTS[deck][dex % COSTS[deck].length]!,
    keywords: keywords.split(' '),
  };
}

export const TEST_CARDS: Record<Deck, readonly PokemonCard[]> = perDeck((deck) =>
  deck === 'pokeball' ? POKEBALL_CARDS : ROWS[deck].map((row) => build(deck, row)),
);
