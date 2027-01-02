/** Las caras del dado de las tiradas: todas se hacen con un d12 salvo las que digan otra cosa. */
export const DIE_SIDES = 12;

/** Una tirada de un dado de `sides` caras: del 1 a `sides`, todas con la misma probabilidad. */
export const rollDie = (sides: number, random: () => number = Math.random) => Math.floor(random() * sides) + 1;
