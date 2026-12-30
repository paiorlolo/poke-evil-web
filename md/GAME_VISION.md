# Visión

Nombre del juego: **Poke Evil**.

Juego de tablero digital por turnos, para navegador, con persistencia local y sin backend.

- Tablero de hexágonos.
- Cartas para invocar criaturas.
- Terreno que se cava o se rellena de tierra, transformando el espacio transitable.
- Inspiración de género: juegos de mesa de invocación y excavación, con la fantasía de coleccionar criaturas.

Terreno: tiles "pointy" sin bordes de Isle of Lore 2 (Steven Colling, licencia en `public/tiles/License.txt`). No transitable: `mountain_grassland.winter` (teñido de marrón oscuro, como roca impenetrable); transitable: `grassland_sparse.green` (apagado: saturación al 30 % y mezcla al 50 % con un tono piedra, para que las criaturas resalten); la variante se sortea en cada visita. Lagos: `grassland_lake_6` con el mismo apagado que el camino y un brillo rosado intermitente; no son transitables ni se modifican. El repositorio y la página pública no incluyen arte de Pokémon.

Para uso local hay sprites de Pokémon en `public/sprites/{dex,formas,megas}/` (`dex/001.png` a `dex/721.png`, numerados por Pokédex). La carpeta está ignorada por git y no se sube; la versión publicada tiene que funcionar sin ella.

Stack: Vite, React, TypeScript, Vitest, GitHub Pages.
