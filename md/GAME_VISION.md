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

- Hasta 4 jugadores; la muestra tiene 4: rojo, amarillo, azul y verde. Las criaturas neutrales llevan contorno blanco. La partida arranca sin Pokémon en el mapa: solo cada personaje junto a su fogata.
- Cada jugador tiene un campamento (un huevo; ver Derrota) con contorno de su color. En la muestra es camino fijo.
- Un panel superior muestra a cada jugador, con espacio para recursos y escuadrones (contenido pendiente).

## Mazos

Cuatro mazos, a la izquierda del tablero, en este orden: Pokeball (rojo), Superball (azul), Ultraball (amarillo anaranjado) y Masterball (violeta). Los dorsos con dibujo están solo en `public/cards/` (ignorada por git); la versión publicada muestra dorsos lisos.

Un clic izquierdo en un dorso roba la carta de arriba de ese mazo; un clic en el descarte recupera su carta de arriba. En ambos casos va a la mano del jugador en turno y todavía no tiene coste ni límite. Cada mazo arranca mezclado con 20 cartas de relleno para probar (`src/domain/testCards.ts`; sus valores son inventados).

Toda carta del juego tiene las esquinas redondeadas (`--card-radius` en `src/ui/styles.css`).

## Recursos

Cada jugador tiene tres recursos: Pokeball, Superball y Ultraball, mostrados como número e icono sobre el color del jugador. La Masterball no se usa por ahora. Al descartar por un recurso, la ball ganada viaja desde los mazos hasta los recursos del jugador. Junto a ellos se muestra cuántas cartas tiene el jugador en la mano (los starters se cuentan aparte, con una ★); al pasar el puntero por ese contador se ve cuántas son de cada mazo. A su derecha, separada, va la XP, que arranca en 0 para todos y todavía no se puede ganar. Los iconos están solo en `public/balls/` (ignorada por git); la versión publicada muestra puntos de color.

## Avatares

Cada jugador tiene un retrato redondo arriba a la derecha de su panel. Los retratos están solo en `public/avatars/` (`p1.png` a `p4.png`, ignorada por git); la versión publicada muestra el número del jugador.

## Personajes

Cada jugador tiene su personaje de cuerpo completo en el tablero, junto a su campamento y con contorno de su color. Las figuras están solo en `public/trainers/` (ignorada por git); la versión publicada muestra un peón.

## Habilidades de personaje

Cada personaje tiene una habilidad, señalizada en un círculo a la izquierda de su avatar. Hay dos tipos: pasiva permanente (símbolo ∞) y de un solo uso por partida (luz verde que se apaga al usarla).

## Vista del tablero

Los paneles de jugador van en una columna a la derecha, uno debajo del otro y centrados en alto; en pantallas bajas se compactan. La línea de tiempo queda sobre el panel del mapa, que ocupa todo el ancho entre los mazos y los jugadores.

El tablero va en un panel propio con escala fija (`ZOOM` en `src/art/HomeBoard.tsx`), porque podrá crecer. Lo que excede el panel se recorre con flechas en los lados, arrastrando desde un hexágono vacío (sin criatura, personaje, lago ni fogata), la rueda, el trackpad o el teclado.

## Zoom del mapa

Dos niveles con transición animada: alejado (todo el tablero entra en el panel) y cercano (la escala `ZOOM`, que es el máximo). Se cambia con la rueda, el pellizco del trackpad o las teclas + y - sobre el panel.

## Descartes

Debajo de cada mazo va su descarte, con la última carta descartada a la vista; se amplía como las de la mano.

## Mano

Debajo del tablero va la mano del jugador, solapada y arqueada en abanico según cuántas cartas tenga (`src/ui/fan.ts`); la carta señalada pasa al frente y se asoma, y arrastrándola se reordena la mano. Arrastrada sobre la columna de mazos, se intercambia por 1 recurso de su mazo (Pokeball, Superball o Ultraball) y pasa a su descarte. Con una Masterball la columna se parte en tres secciones, una por recurso: se obtiene el de la sección donde se la suelta, y la carta va al descarte de Masterball; tras un segundo con el mouse encima, la carta se amplía en el centro de la pantalla. La página no tiene scroll: el tablero usa el alto libre. La composición de las cartas está en `md/CARDS.md`.

**Invocar:** se arrastra la carta al mapa. Hacen falta los recursos de su coste (se consumen) y un lugar adyacente al personaje; se elige entre los hexágonos resaltados (Esc o "Cancelar" para desistir) y la criatura aparece con el borde del color del jugador. La carta sale de la mano. En el mapa, un escuadrón se ve como su integrante más grande (a igual tamaño, el primero en entrar); la excepción es el escuadrón E, el del personaje, que siempre muestra la figura del jugador. Si tiene más de un integrante, tras 0,5 s de hover se despliega en círculo, por encima de todo, mostrándolos a todos, y al salir vuelve a mostrarse solo el mayor.

Al invocar se elige un hexágono adyacente al personaje:

- **Vacío:** forma un escuadrón nuevo; se activa el primero libre (1 a 5, y 6 si lo tiene).
- **Con un escuadrón propio:** el Pokémon se suma, si cabe.
- **El del personaje:** es el escuadrón E. El personaje siempre cuenta como chico, así que admite además 2 Pokémon chicos o 1 mediano, y todos los ínfimos que se quiera.

Un escuadrón admite 3 Pokémon chicos, o 1 chico y 1 mediano, o 1 grande (también puede estar incompleto), y además cualquier cantidad de ínfimos.

**El escuadrón actúa como un solo Pokémon.** Sus atributos combinados:

| Atributo | Cómo se combina |
|---|---|
| ATQ, VIT, ATQ ESP, DEF, VEL, DEF ESP | se suman |
| Movimiento | el menor |
| Mochila, usos de ítems, excavación | se suman |
| Alcance de rango y de magia a distancia | el mayor de cada tipo |
| Magia | la tiene si la tiene alguno |
| Habilidades y palabras clave | todas |

**Ver un escuadrón:** con clic izquierdo sobre un Pokémon del mapa se abre una ventana, sin scroll, con el combinado (si hay más de un integrante) y las cartas que lo componen, el número de escuadrón y el dueño (Esc, "Cerrar" o clic afuera para salir).

## Escuadrones

Pasar el puntero por la viñeta de un escuadrón lo marca en el mapa con ondas y un marcador animado del color del jugador con el identificador del escuadrón (y lo trae a la vista si estaba fuera), y pasarlo por el escuadrón en el mapa marca su viñeta. Un clic en la viñeta abre el detalle.

Cada panel muestra una viñeta por escuadrón, en orden E, 1, 2, 3, 4, 5: con el color del jugador si está en juego y gris si no. El E siempre está en juego y arranca con un integrante, el propio personaje (chico); los demás empiezan apagados. El personaje cuya habilidad da un escuadrón más tiene además el 6 (Giovanni). En cada panel las viñetas ocupan todo el ancho. Un escuadrón con Pokémon estira su viñeta hacia abajo y muestra la silueta de tamaño de cada integrante, la misma de las cartas, con alto proporcional (hasta 4; con más, 3 y "+n"). El panel reserva siempre ese alto: no crece durante la partida. La viñeta crece y se encoge con una transición suave; al invocar, el Pokémon viaja desde el centro del hexágono hasta la viñeta de su escuadrón.

## El personaje

Cada jugador tiene uno de los personajes de la tabla de abajo. Sus atributos entran en la suma del escuadrón E.

## Movimiento

Clic derecho sobre un escuadrón propio abre su menú: **Mover**, **Separar** (ver abajo) y, si tiene poder de excavación, **Excavar** y **Derrumbar**.

- Cada hexágono cuesta 1. El escuadrón se mueve hasta su movimiento (el del integrante más lento).
- No se pisan montaña, lagos ni fogatas, ni se atraviesan escuadrones de otro jugador.
- Se atraviesa un escuadrón propio solo si los dos juntos cabrían en un escuadrón.
- Terminar sobre un escuadrón propio donde se cabe los junta, previa confirmación (o se cancela el movimiento). Queda el número del que estaba en el destino, salvo que alguno sea el E; el otro número vuelve a estar libre. El personaje se mueve con su escuadrón.
- Mientras se elige destino, lo inalcanzable se tiñe de rojo y se dibuja la ruta: sigue al puntero mientras alcance el movimiento y, si no, toma la más corta.
- Al confirmar, el escuadrón recorre la ruta hexágono por hexágono con un solo ease; si había fusión, se junta al llegar.

## Excavar y derrumbar

Son dos acciones distintas, para un escuadrón que en su conjunto tenga poder de excavación. **Excavar** pide además un hexágono adyacente sin excavar (montaña) y **Derrumbar**, uno adyacente excavado. Lagos y fogatas no cuentan para ninguna. Mientras están en curso se ve sobre el escuadrón un pico golpeando (excavar) o rocas cayendo (derrumbar). Mover (o cambiar de una a la otra) las interrumpe y cancela, con confirmación previa; al confirmar se cancelan en el momento, aunque después se aborte el movimiento. Cómo se completan y qué producen está por definir.

Las ocho formas posibles y sus puntos iniciales están en `md/EXCAVATION.md`.

## Línea de tiempo

Entre los jugadores y el mapa. Tiene 15 pasos con cuatro jugadores y 17 con dos o tres. El marcador empieza en el paso 1 y avanza uno con cada criatura invocada (sea en un escuadrón nuevo o existente). El último paso muestra el icono de Dynamax (solo en local); qué pasa al llegar está por definir.

## Separar

Disponible mientras quede algún escuadrón libre, para un escuadrón con más de un Pokémon o para el E con al menos uno (el personaje no se puede separar). El escuadrón se abre en círculo y se elige el Pokémon; después, una casilla adyacente: vacía (forma un escuadrón nuevo) o con un escuadrón propio donde quepa. Interrumpe la excavación o el derrumbe, con aviso. No avanza la línea de tiempo.

## Menú

Al entrar: **Partida rápida** (4 jugadores, con todo lo definido hasta ahora) y **Configurar partida** (ver abajo). La **Configuración** solo está dentro de la partida y tiene por ahora solo el diseño de las cartas Pokémon (nuevo u original, con la misma carta de ejemplo en ambos) y se recuerda entre visitas. En la partida se abre con el engranaje de la esquina superior derecha, sin perder la partida. Desde ahí también se puede **Abandonar partida**, que previa confirmación vuelve al menú.

## Configurar partida

- **Jugadores:** 2 a 4. De a dos usan fogatas opuestas; las fogatas sin jugador quedan como terreno.
- **Personaje y color** (rojo, amarillo, azul o verde) por jugador, sin repetir: elegir uno ya tomado los intercambia.
- **Avance del tiempo:** cada invocación, o máximo una por turno de jugador (con la segunda, solo la primera invocación de cada turno mueve el marcador).
- **Gigantamax:** elegir o aleatorio (por definir).
- **Muerte por colapso:** 5% o 25% (se guarda; el colapso todavía no se resuelve).

La Partida rápida usa 4 jugadores (Brock, Giovanni, Koga y Sabrina), avance en cada invocación, Gigantamax aleatorio y 5%.

## Personajes

Giovanni es el único con un séptimo escuadrón. Todos son de tamaño chico, con movimiento 3, todos los atributos en 12, magia, y los rasgos Agitado, Pícaro y Alegre. Koga y Giovanni ya pueden usar su habilidad; las demás son texto por ahora.

| Personaje | Carga / usa | Hechizos | Habilidad | Medalla |
|---|---|---|---|---|
| Brock | 4 / 4 | — | Permanente: transporta y utiliza hasta 4 objetos | Roca |
| Koga | 2 / 2 | 5 | Una vez: se teletransporta hasta 5 espacios, a un espacio excavado | Alma |
| Sabrina | 2 / 2 | 3 | Una vez: toma el control de una escuadra enemiga sin entrenador a hasta 3 espacios | Pantano |
| Blaine | 2 / 2 | 1 | Una vez: destruye todo en una casilla a rango 1 | Volcán |
| Giovanni | 2 / 2 | — | Una vez: se divide en Jessie y James, con una carta de control libre; no vuelve | Tierra |

## Turnos

El botón **Finalizar turno** pasa al jugador siguiente y descarta lo que estuviera a medio elegir. Al pasar, el mapa se acerca y se desplaza hasta el escuadrón E del jugador que sigue. Cada jugador tiene su mano, sus recursos y sus escuadrones; solo el que está en turno invoca, roba, descarta y manda sobre sus escuadrones. Su panel aparece resaltado.

**Reparto inicial:** una carta de cada mazo (Pokeball, Superball y Ultraball) más un starter al azar, sin repetir: Eevee, Jolteon, Flareon o Vaporeon (`src/domain/starters.ts`). Los starters no son de ningún mazo: cuestan 1 de cada ball y no se pueden entregar por un recurso.

## Equipo Rocket

El menú del escuadrón de Giovanni ofrece **Dividirse en Equipo Rocket**: Giovanni deja el escuadrón y en su lugar quedan James y Jessie (chicos, movimiento 3, atributos 6, cargan y usan 1, magia, sin habilidad). Hace falta un escuadrón libre y que entren los dos (ocupan un lugar más que Giovanni). No hay vuelta atrás y la habilidad queda gastada.

## Habilidades de una vez por partida

El indicador del panel solo informa: se apaga cuando la habilidad se usa desde el menú del escuadrón.

- **Koga, Teletransportarse:** su escuadrón entero se materializa en un espacio excavado hasta 5 hexágonos de distancia, medidos en línea recta (puede cruzar zonas sin excavar). El destino tiene que estar vacío, o tener un escuadrón propio donde quepan los dos (se confirma antes de juntarlos). Interrumpe una excavación o derrumbe, con confirmación.
- **Giovanni, Dividirse:** ver Equipo Rocket.
- **Sabrina y Blaine:** todavía sin implementar.

Con **Separar** uno puede irse a otro escuadrón; el E nunca se queda sin entrenador. En el mapa, un escuadrón con un entrenador se ve como él, y con James y Jessie juntos, como la figura del dúo.

## Mapas

El mapa depende de la cantidad de jugadores (`src/domain/board.ts`). Los tres los dibujó el autor (`src/domain/mapDrawings.ts`): dos jugadores (25×22), tres (25×24) y cuatro (25×26), cada uno con una fogata por jugador, cinco lagos y, alrededor de cada base, **roca indestructible**, que se ve negruzca. No se pisa, ni se excava o derrumba: un escuadrón cuya única montaña vecina es esa roca no puede excavar.

## Derrota

Si el huevo de un jugador es destruido, ese jugador pierde la partida. Todavía no está implementado.

Cada jugador protege un huevo Pokémon (reemplaza a la fogata), con las manchas y el borde de su color. La imagen está solo en local; la versión pública muestra la fogata.
