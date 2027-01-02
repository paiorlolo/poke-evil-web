/** Estructura de las cartas de Pokémon; las reglas de composición están en `md/CARDS.md`. */
export type Deck = 'pokeball' | 'superball' | 'ultraball' | 'masterball';
export type Size = 'infimo' | 'chico' | 'mediano' | 'grande';
export type CostBall = Exclude<Deck, 'masterball'>;
export type Stat = 'atq' | 'vit' | 'defEsp' | 'vel' | 'def' | 'atqEsp';

/** Un valor por cada mazo. */
export function perDeck<T>(value: (deck: Deck) => T): Record<Deck, T> {
  return {
    pokeball: value('pokeball'),
    superball: value('superball'),
    ultraball: value('ultraball'),
    masterball: value('masterball'),
  };
}

export const COST_BALLS: readonly CostBall[] = ['pokeball', 'superball', 'ultraball'];

export interface PokemonCard {
  /** Los starters no son de ningún mazo. */
  deck?: Deck;
  name: string;
  dex: number;
  /** Variante regional del original; por ahora se usa el Pokémon sin variante. */
  region?: 'Alola' | 'Hisui';
  /** Ilustración en `public/` cuando no sale del número de Pokédex. */
  art?: string;
  /** Con 0 no se mueve (el huevo) y no frena a su escuadrón. */
  movement: number;
  /** Ítems que puede cargar. */
  items?: number;
  /** Ítems que puede usar. */
  uses?: number;
  /** Ataque a rango, o efecto de magia a distancia. */
  reach?: { kind: 'rango' | 'magia'; range: number };
  magic?: boolean;
  /** Fuerza de excavación. */
  dig?: number;
  size: Size;
  stats: Record<Stat, number>;
  ability?: { timing: string; text: string; effect?: string };
  cost: Partial<Record<CostBall, number>>;
  /** Gigamax de los portales: borde rosa y sin coste. */
  guardian?: boolean;
  /** No se invoca (el huevo): la carta no tiene la sección de coste. */
  noCost?: boolean;
  /** Robada del descarte o al entrenar: no se puede entregar por recursos. */
  noTrade?: boolean;
  keywords: readonly string[];
}

/** Cartas de prueba: salvo la estructura, los valores son inventados (Corsola copia la referencia). */
export const SAMPLE_HAND: readonly PokemonCard[] = [
  {
    deck: 'pokeball',
    name: 'Corsola',
    dex: 222,
    movement: 3,
    items: 3,
    uses: 2,
    reach: { kind: 'rango', range: 3 },
    magic: true,
    dig: 3,
    size: 'grande',
    stats: { atq: 2, vit: 2, defEsp: 2, vel: 2, def: 6, atqEsp: 2 },
    ability: {
      timing: 'Combate',
      text: 'Si es derrotado en manos de un oponente, se clava a un Pokémon en una escuadra enemiga adyacente.',
      effect: '-3 ATQ (permanente).',
    },
    cost: { pokeball: 1, superball: 2, ultraball: 1 },
    keywords: ['Alocado', 'Raro', 'Alegre'],
  },
  {
    deck: 'superball',
    name: 'Abra',
    dex: 63,
    movement: 2,
    uses: 1,
    reach: { kind: 'magia', range: 4 },
    magic: true,
    size: 'chico',
    stats: { atq: 1, vit: 2, defEsp: 4, vel: 6, def: 1, atqEsp: 5 },
    ability: { timing: 'Invocación', text: 'Puede moverse a cualquier túnel a 3 hexágonos o menos.' },
    cost: { superball: 2 },
    keywords: ['Psíquico', 'Alegre'],
  },
  {
    deck: 'ultraball',
    name: 'Onix',
    dex: 95,
    movement: 4,
    dig: 5,
    size: 'mediano',
    stats: { atq: 4, vit: 5, defEsp: 2, vel: 3, def: 7, atqEsp: 1 },
    ability: { timing: 'Permanente', text: 'Al excavar, deja un túnel también detrás de sí.', effect: '+1 DEF.' },
    cost: { pokeball: 2, ultraball: 2 },
    keywords: ['Roca', 'Serpiente'],
  },
  {
    deck: 'masterball',
    name: 'Mew',
    dex: 151,
    movement: 5,
    items: 1,
    magic: true,
    size: 'infimo',
    stats: { atq: 4, vit: 4, defEsp: 4, vel: 5, def: 4, atqEsp: 6 },
    ability: { timing: 'Combate', text: 'Copia la habilidad del Pokémon enemigo.' },
    cost: { pokeball: 2, superball: 2, ultraball: 3 },
    keywords: ['Legendario', 'Psíquico'],
  },
];

/** Última carta descartada de cada mazo; valores de prueba. */
export const SAMPLE_DISCARDS: Record<Deck, PokemonCard> = {
  pokeball: {
    deck: 'pokeball',
    name: 'Pidgey',
    dex: 16,
    movement: 4,
    items: 1,
    size: 'chico',
    stats: { atq: 2, vit: 2, defEsp: 2, vel: 4, def: 1, atqEsp: 1 },
    ability: { timing: 'Permanente', text: 'Puede pasar sobre lagos al moverse.' },
    cost: { pokeball: 1 },
    keywords: ['Ave', 'Volador'],
  },
  superball: {
    deck: 'superball',
    name: 'Machop',
    dex: 66,
    movement: 3,
    items: 2,
    uses: 1,
    dig: 2,
    size: 'mediano',
    stats: { atq: 5, vit: 4, defEsp: 2, vel: 2, def: 3, atqEsp: 1 },
    ability: { timing: 'Combate', text: 'Gana fuerza contra un Pokémon de mayor tamaño.', effect: '+2 ATQ.' },
    cost: { pokeball: 1, superball: 1 },
    keywords: ['Luchador', 'Alegre'],
  },
  ultraball: {
    deck: 'ultraball',
    name: 'Misdreavus',
    dex: 200,
    movement: 3,
    reach: { kind: 'magia', range: 2 },
    magic: true,
    size: 'infimo',
    stats: { atq: 1, vit: 2, defEsp: 3, vel: 5, def: 1, atqEsp: 6 },
    ability: { timing: 'Invocación', text: 'El Pokémon enemigo más cercano no puede moverse este turno.' },
    cost: { superball: 1, ultraball: 2 },
    keywords: ['Tímido', 'Gas'],
  },
  masterball: {
    deck: 'masterball',
    name: 'Dragonite',
    dex: 149,
    movement: 6,
    items: 2,
    reach: { kind: 'rango', range: 3 },
    magic: true,
    dig: 4,
    size: 'grande',
    stats: { atq: 8, vit: 6, defEsp: 5, vel: 4, def: 5, atqEsp: 6 },
    ability: { timing: 'Combate', text: 'Ataca primero aunque tenga menos VEL.' },
    cost: { pokeball: 3, superball: 2, ultraball: 3 },
    keywords: ['Dragón', 'Legendario'],
  },
};
