# Visión

Nombre del juego: **Poke Evil**.

Juego de tablero digital por turnos, para navegador, con persistencia local y sin backend.

- Tablero de hexágonos.
- Cartas para invocar criaturas.
- Terreno que se cava o se rellena de tierra, transformando el espacio transitable.
- Inspiración de género: juegos de mesa de invocación y excavación, con la fantasía de coleccionar criaturas.

Terreno: tiles "pointy" sin bordes de Isle of Lore 2 (Steven Colling, licencia en `public/tiles/License.txt`). No transitable: `mountain_grassland.winter` (teñido de marrón oscuro, como roca impenetrable); transitable: `grassland_sparse.green` (apagado: saturación al 30 % y mezcla al 50 % con un tono piedra, para que las criaturas resalten); la variante se sortea en cada visita. Lagos: `grassland_lake_6` con sus colores originales y un brillo rosado intermitente; no son transitables ni se modifican. El repositorio y la página pública no incluyen arte de Pokémon.

Para uso local hay sprites de Pokémon en `public/sprites/{dex,formas,megas}/` (`dex/001.png` a `dex/721.png`, numerados por Pokédex). La carpeta está ignorada por git y no se sube; la versión publicada tiene que funcionar sin ella.

Stack: Vite, React, TypeScript, Vitest, GitHub Pages.

## Jugadores

- Hasta 4 jugadores; la muestra tiene 4: rojo, amarillo, azul y verde. Las criaturas neutrales llevan contorno blanco.
- Cada jugador tiene un campamento (fogata) con contorno de su color. En la muestra es camino fijo.
- Un panel superior muestra a cada jugador, con espacio para recursos y escuadrones (contenido pendiente).

## Mazos

Cuatro mazos, a la izquierda del tablero, en este orden: Pokeball (rojo), Superball (azul), Ultraball (amarillo anaranjado) y Masterball (violeta). Los dorsos con dibujo están solo en `public/cards/` (ignorada por git); la versión publicada muestra dorsos lisos.

Toda carta del juego tiene las esquinas redondeadas (`--card-radius` en `src/ui/styles.css`).

## Recursos

Cada jugador tiene tres recursos: Pokeball, Superball y Ultraball, mostrados como número e icono sobre el color del jugador. La Masterball no se usa por ahora. Los iconos están solo en `public/balls/` (ignorada por git); la versión publicada muestra puntos de color.

## Avatares

Cada jugador tiene un retrato redondo arriba a la derecha de su panel. Los retratos están solo en `public/avatars/` (`p1.png` a `p4.png`, ignorada por git); la versión publicada muestra el número del jugador.

## Personajes

Cada jugador tiene su personaje de cuerpo completo en el tablero, junto a su campamento y con contorno de su color. Las figuras están solo en `public/trainers/` (ignorada por git); la versión publicada muestra un peón.

## Habilidades de personaje

Cada personaje tiene una habilidad, señalizada en un círculo a la izquierda de su avatar. Hay dos tipos: pasiva permanente (símbolo ∞) y de un solo uso por partida (luz verde que se apaga al usarla).

## Vista del tablero

El tablero va en un panel propio con escala fija (`ZOOM` en `src/art/HomeBoard.tsx`), porque podrá crecer. Lo que excede el panel se recorre con flechas en los lados, la rueda, el trackpad o el teclado.
