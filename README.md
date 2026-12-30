# poke-evil-web

Juego de tablero digital por turnos sobre hexágonos (nombre provisorio: **Hondura**): se juegan cartas para invocar criaturas y el terreno se cava o se rellena, cambiando el espacio transitable.

Los tiles de terreno de `public/tiles/` son de "Isle of Lore 2: Hex Tiles", de Steven Colling (`public/tiles/License.txt`).

## Comandos

```
npm install
npm run dev
npm test
npm run build
```

## Publicación

Cada push a `main` corre tests y build, y publica `dist/` en GitHub Pages (`.github/workflows/deploy.yml`). En el repositorio: Settings → Pages → Source: GitHub Actions.
