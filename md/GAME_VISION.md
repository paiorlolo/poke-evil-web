# Visión

Nombre del juego: **Poke Evil**.

Juego de tablero digital por turnos, para navegador, con persistencia local y sin backend.

- Tablero de hexágonos.
- Cartas para invocar criaturas.
- Terreno que se cava o se rellena de tierra, transformando el espacio transitable.
- Inspiración de género: juegos de mesa de invocación y excavación, con la fantasía de coleccionar criaturas.

Terreno: tiles "pointy" sin bordes de Isle of Lore 2 (Steven Colling, licencia en `public/tiles/License.txt`). No transitable: `mountain_grassland.winter` (teñido de marrón oscuro, como roca impenetrable); transitable: `grassland_sparse.green` (apagado: saturación al 30 % y mezcla al 50 % con un tono piedra, para que las criaturas resalten); la variante se sortea en cada visita. Portales de aparición (antes «lagos»): `grassland_lake_6` con sus colores originales y un brillo rosado intermitente; se atraviesan al moverse pero nadie termina ahí, y no se modifican. Todos menos el central van numerados (habrá cartas y eventos que nombren un portal): el 1 es el más cercano a la fogata del jugador 1 y siguen en sentido horario (con dos igual de cerca, como en el mapa de dos, el primero en ese sentido desde la fogata). El número va en un rombo de Isle of Lore 2 (`public/tiles/numbers/`) en la parte inferior del hexágono. El repositorio y la página pública no incluyen arte de Pokémon.

Cada Pokémon tiene dos imágenes: en el **mapa**, su versión pixelada (`sprites/dex/`); en la **carta**, su ilustración (`sprites/cartas/`, `0001.png` a `1025.png`, copiada de `Pokemon-master/assets/thumbnails-compressed`), también solo local, recortada al hexágono central de la carta: llega a tocar sus bordes, no se sale y el borde se dibuja encima. Cada una tiene su tamaño según su forma, para perder a lo sumo un 2 % del dibujo (`python scripts/fit-art.py` genera `src/ui/artFit.json`).

Para uso local hay sprites de Pokémon en `public/sprites/{dex,formas,megas}/` (`dex/001.png` a `dex/721.png`, numerados por Pokédex). La carpeta está ignorada por git y no se sube; la versión publicada tiene que funcionar sin ella.

**Fondo atrapado en los sprites.** Algunos venían con blanco sin recortar en huecos cerrados (entre un brazo y la cabeza). Todo sprite nuevo se revisa con `python scripts/sprite-holes.py`: lista los que faltan mirar, borra las zonas que se le indiquen (nunca solas, pueden ser ojos o dientes) y repone las ya corregidas si se vuelven a copiar los originales.

Stack: Vite, React, TypeScript, Vitest, GitHub Pages.

## Jugadores

- Hasta 4 jugadores; la muestra tiene 4: rojo, amarillo, azul y verde. Las criaturas neutrales llevan contorno blanco. La partida arranca sin Pokémon en el mapa: solo cada personaje junto a su fogata.
- Cada jugador tiene un campamento (un huevo; ver Derrota) con contorno de su color. En la muestra es camino fijo.
- Un panel superior muestra a cada jugador, con espacio para recursos y escuadrones (contenido pendiente).

## Mazos

Cuatro mazos, a la izquierda del tablero, en este orden: Pokeball (rojo), Superball (azul), Ultraball (amarillo anaranjado) y Masterball (violeta). Los dorsos con dibujo están solo en `public/cards/` (ignorada por git); la versión publicada muestra dorsos lisos.

Solo se roba al empezar el turno y al **Entrenar**; no hay robo libre.

**Robo del turno (obligatorio).** Al empezar su turno se abre un popup con los mazos en fila (el panel lateral girado 90 grados a la izquierda) y el tope de cada descarte asomando debajo de su mazo, como en el panel. El popup (y el de la carta ya robada) se puede ocultar con **Ver partida** para mirar el estado antes de decidir; el robo sigue pendiente. Si toma la del descarte, va a la mano y no se puede entregar por recursos. Si roba de un mazo, en el acto decide: quedársela, o descartarla para recibir en el E lo que dice su coste **de un solo tipo de ball** (con coste 1 Superball y 2 Ultraball: 1 Superball o 2 Ultraball). Hasta resolverla no puede hacer otra cosa ni finalizar el turno.

**Recursos del escuadrón.** El detalle de un escuadrón muestra junto a su título las balls que lleva, de los tres tipos (un neutral no lleva).

**Eventos.** Cada mazo tiene cartas de evento mezcladas, en distinta proporción: Pokeball 4, Superball 6, Ultraball 8 y Masterball 10. Al robar una (en el robo del turno o al entrenar) se muestra apaisada, se encola en la columna entre el mapa y los jugadores y se roba otra carta del mismo mazo; si también es un evento, se encola detrás, y así hasta que sale una carta que no lo es. Al finalizar el turno, el jugador activo resuelve los encolados de a uno, en orden de llegada, y recién entonces pasa el turno. Los eventos de los mazos todavía no tienen efecto al resolverse (`src/domain/events.ts`); los del mazo de excavación, de marco marrón, sí (ver `EXCAVATION.md`).

**Partida sin restricciones** (botón del menú, solo para probar): todos arrancan con 50 de cada ball; no hay robo obligatorio y cada clic en un mazo roba a la mano; movimientos, acciones y habilidades no se gastan; el bloqueo y lo que se está excavando no impiden actuar (sus marcas se siguen viendo). Los eventos funcionan igual. Tiene además un **explorador de mazos** (botón ▦, arriba a la derecha): todas las cartas por mazo, más starters, huevo, personajes, Guardianes y eventos (los de los mazos y los del mazo de excavación); al elegir una se ve grande y, si se invoca, como queda en el mapa (tamaño del tablero, con el color de cada dueño o neutral). Y un **dado de 12 caras** (botón d12) para probar cómo se ve una tirada, del 1 al 12: es solo una simulación, no tiene efecto en la partida.

**Entrenar** (menú del E, una vez por turno): robar de un mazo o del tope de un descarte. Consume todo su movimiento y su acción del turno; si ya se movió, no puede. La carta así robada no se puede entregar por recursos. Cada mazo arranca mezclado con 20 cartas de relleno para probar (`src/domain/testCards.ts`; sus valores son inventados).

Toda carta del juego tiene las esquinas redondeadas (`--card-radius` en `src/ui/styles.css`).

## Recursos

**Cada escuadrón tiene sus propios recursos** (Pokeball, Superball y Ultraball; la Masterball no se usa por ahora). Su viñeta muestra cuántas tiene de cada tipo que lleve; sin ninguna, no muestra nada. La ball ganada al descartar una carta va **siempre al escuadrón E**, y las invocaciones las paga el E. Al juntarse dos escuadrones sus balls se suman; al separarse figuras, quedan en el de origen.

La mano y la EXP son del jugador y van en el encabezado de su panel, a la izquierda del indicador de habilidad y el avatar: cuántas cartas tiene (los starters se cuentan aparte, con una ★; al pasar el puntero se ve cuántas son de cada mazo) y la EXP, que arranca en 0 y todavía no se puede ganar. Los iconos están solo en `public/balls/` (ignorada por git); la versión publicada muestra puntos de color.

## Avatares

Cada jugador tiene un retrato redondo arriba a la derecha de su panel. Los retratos están solo en `public/avatars/` (`p1.png` a `p4.png`, ignorada por git); la versión publicada muestra el número del jugador.

## Personajes

Cada jugador tiene su personaje de cuerpo completo en el tablero, junto a su campamento y con contorno de su color. Las figuras están solo en `public/trainers/` (ignorada por git); la versión publicada muestra un peón.

## Habilidades de personaje

Cada personaje tiene una habilidad, señalizada en un círculo a la izquierda de su avatar. Hay dos tipos: pasiva permanente (símbolo ∞) y de un solo uso por partida (luz verde que se apaga al usarla).

## Vista del tablero

Los paneles de jugador van en una columna a la derecha, uno debajo del otro y centrados en alto; en pantallas bajas se compactan. La línea de tiempo queda sobre el panel del mapa, que ocupa el ancho entre los mazos y una columna libre junto a los jugadores (`--events-width`). Esa columna está reservada: a la derecha de la línea de tiempo irá un botón para ver el Gigantamax (sin implementar), y a la derecha del mapa van los eventos por resolver.

El tablero va en un panel propio con escala fija (`ZOOM` en `src/art/HomeBoard.tsx`), porque podrá crecer. Lo que excede el panel se recorre con flechas en los lados, arrastrando desde un hexágono vacío (sin criatura, personaje, portal ni fogata), la rueda, el trackpad o el teclado.

## Zoom del mapa

Dos niveles con transición animada: alejado (todo el tablero entra en el panel) y cercano (la escala `ZOOM`, que es el máximo). Se cambia con la rueda, el pellizco del trackpad o las teclas + y - sobre el panel.

## Descartes

Debajo de cada mazo va su descarte, con la última carta descartada a la vista; se amplía como las de la mano.

## Mano

Debajo del tablero va la mano del jugador, solapada y arqueada en abanico según cuántas cartas tenga (`src/ui/fan.ts`); la carta señalada pasa al frente y se asoma, y arrastrándola se reordena la mano. Arrastrada sobre la columna de mazos, se intercambia por 1 recurso de su mazo (Pokeball, Superball o Ultraball) y pasa a su descarte. Con una Masterball la columna se parte en tres secciones, una por recurso: se obtiene el de la sección donde se la suelta, y la carta va al descarte de Masterball; tras un segundo con el mouse encima, la carta se amplía en el centro de la pantalla. La página no tiene scroll: el tablero usa el alto libre. La composición de las cartas está en `md/CARDS.md`.

**Invocar:** se arrastra la carta al mapa. Hacen falta los recursos de su coste (se consumen) y un lugar adyacente al personaje; se elige entre los hexágonos resaltados (Esc o "Cancelar" para desistir) y la criatura aparece con el borde del color del jugador. La carta sale de la mano. En el mapa, un escuadrón se ve como su integrante más grande (a igual tamaño, el primero en entrar); la excepción es el escuadrón E, el del personaje, que siempre muestra la figura del jugador. Si tiene más de un integrante, tras 0,5 s de hover se despliega en círculo, por encima de todo, mostrándolos a todos, y al salir vuelve a mostrarse solo el mayor.

Al invocar se elige un hexágono adyacente al personaje (puede ser el del propio huevo):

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

**Ver un escuadrón:** con clic izquierdo sobre un Pokémon del mapa se abre una ventana, sin scroll, con el combinado (siempre, también en los neutrales y aunque tenga un solo integrante; cada habilidad con la cara de su dueño y el color de su mazo, sin las keywords) y las cartas que lo componen, encabezada «Jugador # - Escuadrón #» (Esc, "Cerrar" o clic afuera para salir).

**Vista previa en el mapa.** Al dejar el puntero sobre un escuadrón de dos o más, sus figuras se despliegan en círculo, sin contorno. El ojo del centro abre el detalle. El escuadrón E y los que llevan a Jessie o James (Giovanni dividido) muestran siempre a su personaje y no admiten cambiarlo. En los demás escuadrones propios, un clic en una figura la elige para representarlo en el mapa (si esa figura se va del escuadrón, vuelve la de siempre). La elección es propia de cada sesión: cuando haya juego online solo cambia lo que ve quien la hizo, y los demás jugadores ven ese escuadrón con las reglas por defecto (personaje o, sin él, el Pokémon de mayor tamaño).

## Escuadrones

Pasar el puntero por la viñeta de un escuadrón lo marca en el mapa con ondas y un marcador animado del color del jugador con el identificador del escuadrón (y lo trae a la vista si estaba fuera), y pasarlo por el escuadrón en el mapa marca su viñeta. Un clic en la viñeta abre el detalle.

Cada panel muestra una viñeta por escuadrón, en orden E, 1, 2, 3, 4, 5: con el color del jugador si está en juego y gris si no. El E siempre está en juego y arranca con un integrante, el propio personaje (chico); los demás empiezan apagados. El personaje cuya habilidad da un escuadrón más tiene además el 6 (Giovanni). En cada panel las viñetas ocupan todo el ancho. Un escuadrón con Pokémon estira su viñeta hacia abajo y muestra la silueta de tamaño de cada integrante, la misma de las cartas, con alto proporcional (hasta 4; con más, 3 y "+n"). El panel reserva siempre ese alto: no crece durante la partida. La viñeta crece y se encoge con una transición suave; al invocar, el Pokémon viaja desde el centro del hexágono hasta la viñeta de su escuadrón.

## El personaje

Cada jugador tiene uno de los personajes de la tabla de abajo. Sus atributos entran en la suma del escuadrón E.

## Movimiento

Clic derecho sobre un escuadrón propio abre su menú: **Mover**, **Separar** (ver abajo) y, si tiene poder de excavación, **Excavar** y **Derrumbar**.

- Cada hexágono cuesta 1. El escuadrón se mueve hasta su movimiento (el del integrante más lento).
- No se pisan montaña ni fogatas, ni se atraviesan escuadrones de otro jugador.
- Los **portales de aparición** se atraviesan, pero el movimiento no puede terminar en ellos.
- Al pasar adyacente a un enemigo (de otro jugador o, cuando existan, errantes neutrales) el movimiento se corta ahí y **los dos** escuadrones quedan **bloqueados** (un solo icono de combate entre los dos) mientras sigan juntos. Al empezar su turno, cada jugador tiene que iniciar combate con sus escuadrones bloqueados (hoy solo se avisa). Un portal adyacente a un enemigo no se puede usar. Las reglas están en «Combate».
- Los ítems del piso se recogen al pasar (todavía no hay ítems en el juego).
- Se atraviesa un escuadrón propio solo si los dos juntos cabrían en un escuadrón.
- Terminar sobre un escuadrón propio donde se cabe los junta, previa confirmación (o se cancela el movimiento). Queda el número del que estaba en el destino, salvo que alguno sea el E; el otro número vuelve a estar libre. El personaje se mueve con su escuadrón.
- Mientras se elige destino, lo inalcanzable se tiñe de rojo y se dibuja la ruta: sigue al puntero mientras alcance el movimiento y, si no, toma la más corta.
- Al confirmar, el escuadrón recorre la ruta hexágono por hexágono con un solo ease; si había fusión, se junta al llegar.

## Combate

**Panel de combate.** Muestra un hexágono por lado, con la ilustración del representante del escuadrón según la regla general (no el elegido en la sesión) y alrededor los seis atributos combinados: en blanco sin alteraciones, en verde si una habilidad lo subió y en rojo si lo bajó. Debajo va la lista de quienes lo componen con sus habilidades, como en el detalle del escuadrón; al quedarse sobre una se ve su carta. Se elige sobre el propio hexágono como en un menú radial: al pasar el mouse se pinta el atributo y, en un tono menor, sus dos adyacentes, espejados en el otro hexágono. Durante las tiradas queda marcado fuerte el atributo en juego.

Reglas en `src/domain/combat.ts`, pantalla en `src/ui/CombatView.tsx`. Por ahora solo cuerpo a cuerpo (el ataque a distancia se define más adelante). **Todas las tiradas de combate usan un d12.**

**Cuándo.** Un jugador elige combatir contra un escuadrón enemigo adyacente (acción principal del menú contextual), incluso en el mismo turno en que se movió hasta ahí, si le queda la acción. Además, si empieza su turno adyacente a un enemigo, el combate es obligatorio y no gasta la acción principal. El jugador activo es el atacante. El mapa se mueve solo al combate obligatorio.

**Refuerzos.** Los aliados adyacentes a la vez al escuadrón que ataca y al que defiende suman sus atributos como si todos fueran un mismo escuadrón. Del lado defensor vale igual: dos defensores adyacentes entre sí y ambos adyacentes al atacante se enfrentan combinados.

**Resolución: mejor de 3.** En cada ronda se compara un stat de cada lado, sumándole a cada uno una tirada de d12. Si hay empate, se vuelve a tirar en el mismo stat. Quien gana dos rondas gana el combate (la tercera no se juega).

- El atacante siempre elige el primer stat y se tira; resuelta esa ronda, el defensor elige el segundo. Con el primero quedan definidos los tres que compiten; elegir el segundo solo fija el orden, y va a pesar cuando haya más habilidades.
- El primero es el central: los otros dos tienen que ser sus vecinos en el orden circular ATQ → VIT → DEF ESP → VEL → DEF → ATQ ESP → ATQ. Con VIT primero, son ATQ y DEF ESP.
- «Atacar primero» (habilidades) significa elegir el primer stat, sea atacante o defensor; el otro lado elige el segundo. Si la tienen los dos, elige el atacante.
- Un neutral elige lo que más chances le da.

**Acciones.** El ataque voluntario es la acción principal: tras usarla no se puede volver a atacar en ese turno, pero el enemigo que siga al lado queda obligado en el suyo. Con varios enemigos adyacentes, el atacante elige contra cuál.

**Huevo.** Un huevo solo se puede atacar (defiende con sus atributos y su dueño elige el segundo stat). Un escuadrón parado sobre su huevo pelea con los atributos del huevo sumados; si pierde, su jugador queda eliminado, igual que si cae el E.

**Consecuencias.**

- El vencedor se queda donde está; el escuadrón derrotado sale de la partida y sus cartas de Pokémon se eliminan.
- Cuerpo a cuerpo (hoy el único combate), las balls del derrotado pasan en el acto al escuadrón vencedor.
- Sus MTs y bayas caen al suelo en su hexágono; si ganó un jugador puede saquearlas en el acto y lo que deje queda ahí. Si gana un neutral (o un huevo solo), caen también las balls.
- El escuadrón vencedor gana además 1 Superball por cada Pokémon derrotado.
- Si muere el escuadrón E, su jugador queda eliminado: desaparecen su huevo y todos sus escuadrones, con todo lo que cargaban (balls, MTs y bayas). Su panel queda en gris, con la etiqueta «Eliminado».

**Botín en el suelo** (`src/domain/loot.ts`). Solo balls: se ven las balls y sus cantidades, y se recogen al pasar. Con cartas (MTs o bayas, que todavía no existen): una marca (`public/overlays/flair.png`, arte de terceros fuera de git) con una letra, A, B, C…; llena el hexágono y, con un escuadrón encima, va chica abajo, como el número de un portal. Un clic la examina; al pasar por encima se elige qué llevarse. Lo que se deja queda en la marca y, si quedan solo balls, vuelven a verse las balls. En la partida sin restricciones hay un botín de muestra junto al primer jugador. Hay además dos escuadrones de muestra del segundo jugador cerca (Pidgey y Machop, con 2 Pokeball cada uno) para probar el combate.

**Dados.** Cada d12 es del color de quien lo tira (blanco el neutral).

**EXP.** La gana el vencedor, atacante o defensor, sumando cada integrante derrotado. Un entrenador cuenta como chico.

| Tamaño | Neutral | De un jugador |
|---|---|---|
| Grande | 3 | 9 |
| Mediano | 2 | 6 |
| Chico | 1 | 3 |
| Ínfimo | 0,5 | 1,5 |

## Excavar y derrumbar

Son dos acciones distintas, para un escuadrón que en su conjunto tenga poder de excavación. **Excavar** pide además un hexágono adyacente sin excavar (montaña) y **Derrumbar**, uno adyacente excavado. Portales y fogatas no cuentan para ninguna. Mientras están en curso se ve sobre el escuadrón un pico golpeando (excavar) o rocas cayendo (derrumbar). Hasta terminarlas, el escuadrón **no puede moverse ni hacer ninguna otra acción** (tampoco cambiar de una a la otra, teletransportarse, dividirse ni, si es el E, invocar); solo continuarlas en los turnos siguientes. Si ese turno todavía no trabajó, pueden salir figuras (incluidas las que excavan) a un escuadrón nuevo o existente, siempre que quede al menos una con excavación. Si lo atacan y sobrevive, sigue normalmente (el combate está por definir). Al colocar la loseta, el escuadrón puede avanzar una casilla hacia el área nueva (sin implementar).

**Tiempos.** Empezar un trabajo deja 3 tiempos. Cada turno posterior en que se repite la misma acción se le resta el poder de excavación del escuadrón; al llegar a 0 se completa. Con poder 4 o más se completa en el mismo turno en que se empieza. Los tiempos que faltan se ven sobre el escuadrón.

**La forma.** Al completarse sale al azar una de las ocho (el mazo de excavación, que no se ve en pantalla, todavía no existe) y el jugador la coloca: puede girarla (botón, tecla R o clic derecho), no reflejarla. Un punto inicial tiene que caer junto al escuadrón, sobre montaña al excavar y sobre terreno excavado al derrumbar; el resto puede solaparse con cualquier cosa menos: al excavar, la roca indestructible; al derrumbar, los portales (también el central) y los huevos. Lo excavado queda transitable y lo derrumbado, montaña. Si la forma no entra de ninguna manera, se avisa y el terreno no cambia. Un trabajo que se queda sin terreno al lado se abandona.

El Templo, el Sagrario y la Sala del trono abren además un **portal de aparición** nuevo, sin número, al colocarlos excavando. Las ocho formas posibles y sus puntos iniciales están en `md/EXCAVATION.md`.

## Línea de tiempo

Entre los jugadores y el mapa. Tiene 15 pasos con cuatro jugadores y 17 con dos o tres. El marcador empieza en el paso 1 y avanza uno con cada criatura invocada (sea en un escuadrón nuevo o existente). El último paso muestra el icono de Dynamax (solo en local); qué pasa al llegar está por definir.

## Soltar

El escuadrón E puede **soltar** un Pokémon propio, de su escuadrón o de uno adyacente (menú del E → «Soltar»). La carta va al descarte de su mazo y el E recibe las balls de su coste. No se sueltan los personajes ni los starters. Si un escuadrón queda vacío, sale del mapa, libera su número y sus balls pasan al E. No se puede si el E está excavando; de un escuadrón que excava valen las mismas trabas que para separar. Es una acción menor: no consume la acción del turno.

## Separar

Disponible mientras quede algún escuadrón libre, para un escuadrón con más de un Pokémon o para el E con al menos uno (el personaje no se puede separar). El escuadrón se abre en círculo y se elige el Pokémon; después, una casilla adyacente: vacía (forma un escuadrón nuevo) o con un escuadrón propio donde quepa. Excavando tiene límites (ver «Excavar y derrumbar»). No avanza la línea de tiempo.

## Menú

Al entrar: **Partida rápida** (4 jugadores, con todo lo definido hasta ahora) y **Configurar partida** (ver abajo). La **Configuración** solo está dentro de la partida y tiene por ahora solo el diseño de las cartas Pokémon (nuevo u original, con la misma carta de ejemplo en ambos) y se recuerda entre visitas. En la partida se abre con el engranaje de la esquina superior derecha, sin perder la partida. A su izquierda está el botón «?» (**Hoja de Ayuda**), todavía sin contenido. Desde ahí también se puede **Abandonar partida**, que previa confirmación vuelve al menú.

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

**Acciones por turno.** Cada escuadrón puede, en el turno de su dueño, **moverse una vez** y hacer **una sola acción principal** (en cualquier orden). Las acciones menores no consumen la acción.

**Recoger del mapa.** Al terminar de caminar, cada ball recogida en el camino (por ejemplo, en un portal de aparición) vuela del mapa a los recursos del escuadrón que la juntó, como al entregar una carta por una ball.

**Finalizar el turno.** Si a algún escuadrón propio todavía le queda moverse o hacer su acción principal (y de verdad puede: tiene a dónde ir, o algo que excavar, derrumbar o entrenar), se pide confirmación. En la partida sin restricciones no se pregunta.

**Personaje al azar.** Al configurar la partida cada jugador puede elegir «?»: al comenzar se sortea entre los personajes que nadie eligió, así nunca se repiten.

| Acción | Tipo |
|---|---|
| Excavar, Derrumbar | principal |
| Entrenar (solo el E; además consume todo su movimiento) | principal |
| Invocar (siempre la hace el escuadrón E; en una se pueden invocar varios) | principal |
| Separar, Teletransportarse, Dividirse en Equipo Rocket | por clasificar (hoy no consumen nada) |

**Invocar** es la primera opción del menú del E (también se abre al arrastrar una carta al mapa). La invocación queda abierta para sumar más cartas hasta «Terminar invocación», hacer otra cosa o pasar el turno.

**Invocación y movimiento** (solo el E invoca):

- El escuadrón nuevo puede hacer una acción enseguida; uno que ya estaba y recibe criaturas, si todavía no la hizo.
- Si el E camina, antes o después de invocar, los que recibieron criaturas no se mueven. Por lo mismo, si uno de ellos camina primero, el E ya no puede moverse.
- El movimiento no se parte en tramos: solo quien recibe criaturas sigue caminando.
- Si el E no caminó, pueden moverse; uno que ya se había movido sigue con lo que le quede de movimiento.
- Invocar en el propio E no le impide moverse, pero si camina, lo invocado en él no se puede separar ese turno.
- La línea de tiempo avanza por criatura invocada (ítems y hechizos, cuando existan, no la avanzan).

**Excavaciones en curso.** En los turnos siguientes solo ocupan la acción si se elige **Continuar excavando** o **Continuar derrumbando**.

Si las figuras de un escuadrón pasan a otro (al separar o juntar), lo ya gastado va con ellas. El panel del jugador en turno marca en cada escuadrón **M** (movimiento) y **A** (acción), apagadas al gastarlas. En el mapa, un escuadrón que ya gastó movimiento y acción se ve en gris, con el contorno de su color. También se ven así todos los escuadrones de los jugadores que no están en turno (los huevos no cambian).

El botón **Finalizar turno** pasa al jugador siguiente y descarta lo que estuviera a medio elegir. Un clic en el avatar de un jugador lleva el mapa a su escuadrón E. En el popup de robo, pasar el mouse por un descarte amplía la carta. Al empezar la partida el mapa arranca sobre el escuadrón E del jugador 1; al pasar, el mapa se acerca y se desplaza hasta el escuadrón E del jugador que sigue. Cada jugador tiene su mano, sus recursos y sus escuadrones; solo el que está en turno invoca, roba, descarta y manda sobre sus escuadrones. Su panel aparece resaltado.

**Reparto inicial:** una carta de cada mazo (Pokeball, Superball y Ultraball) más un starter al azar, sin repetir: Eevee, Jolteon, Flareon o Vaporeon (`src/domain/starters.ts`). Los starters no son de ningún mazo: cuestan 1 de cada ball y no se pueden entregar por un recurso.

## Equipo Rocket

El menú del escuadrón de Giovanni ofrece **Dividirse en Equipo Rocket**: Giovanni deja el escuadrón y en su lugar quedan James y Jessie (chicos, movimiento 3, atributos 6, cargan y usan 1, magia, sin habilidad). Hace falta un escuadrón libre y que entren los dos (ocupan un lugar más que Giovanni). No hay vuelta atrás y la habilidad queda gastada.

## Habilidades de una vez por partida

El indicador del panel solo informa: se apaga cuando la habilidad se usa desde el menú del escuadrón.

- **Koga, Teletransportarse:** su escuadrón entero se materializa en un espacio excavado hasta 5 hexágonos de distancia, medidos en línea recta (puede cruzar zonas sin excavar). El destino tiene que estar vacío, o tener un escuadrón propio donde quepan los dos (se confirma antes de juntarlos). No se puede mientras excava o derrumba. Se ve como una desmaterialización en el origen (la figura se estira en un hilo de luz) y una materialización en el destino.
- **Giovanni, Dividirse:** ver Equipo Rocket.
- **Sabrina y Blaine:** todavía sin implementar.

Con **Separar** uno puede irse a otro escuadrón; el E nunca se queda sin entrenador. En el mapa, un escuadrón con un entrenador se ve como él, y con James y Jessie juntos, como la figura del dúo.

## Mapas

El mapa depende de la cantidad de jugadores (`src/domain/board.ts`). Los tres los dibujó el autor (`src/domain/mapDrawings.ts`): dos jugadores (25×22), tres (25×24) y cuatro (25×26), cada uno con una fogata por jugador, cinco portales de aparición y, alrededor de cada base, **roca indestructible**, que se ve negruzca. No se pisa, ni se excava o derrumba: un escuadrón cuya única montaña vecina es esa roca no puede excavar.

## Aparición

Al empezar la partida se hace una **tirada de aparición** en cada portal, incluido el foso central, con dos dados de 4 caras (`src/domain/spawn.ts`).

En una partida configurada o rápida, antes del turno del primer jugador las tiradas se muestran solas, portal por portal: el mapa va a cada uno, ruedan dos d4 con lo que representan (ball o carta; cantidad o dorso del mazo) y recién entonces aparece lo que salió. No hay que tocar nada. Terminadas, como al empezar cada turno, el mapa enfoca el escuadrón E del jugador activo (salvo que haya un combate obligatorio, que manda). La partida sin restricciones empieza con todo ya puesto.

Los dados:

| Primer dado | Qué aparece | Segundo dado |
|---|---|---|
| 1 | balls Pokeball | cuántas (1 a 4) |
| 2 | balls Superball | cuántas (1 a 4) |
| 3 | balls Ultraball | cuántas (1 a 4) |
| 4 | una carta, que se invoca ahí como neutral | de qué mazo: 1 Pokeball, 2 Superball, 3 Ultraball, 4 Masterball |

Un clic en un neutral muestra su carta, la que salió del mazo. Las balls se ven con su icono y un círculo con la cantidad, y se las lleva el primer escuadrón que pase por encima; los Pokémon, con contorno blanco. La carta sale de su mazo. Un neutral cuenta como enemigo al moverse (corta y bloquea a quien pasa al lado) y el portal que ocupa no se atraviesa. Si la carta que sale es una Berry o una MT, se queda en el portal (sin implementar: los mazos de prueba solo tienen Pokémon).

## Derrota

Si el huevo de un jugador es destruido, ese jugador pierde la partida. Todavía no está implementado.

**Huevo Pokémon.** Carta de marco negro como la de los starters, con la diagramación de la de personaje (sin coste): tamaño ínfimo, 5 en los seis atributos, sin movimiento, carga, usos, rango, magia, excavación, habilidad ni tags. Es estático. Un escuadrón propio puede pararse encima (caminando, separándose, teletransportándose o invocado ahí directamente) y mientras está ahí se combina con él: suma sus atributos y se ve en el detalle del escuadrón. Al irse el escuadrón, el huevo queda siempre donde está. No frena al escuadrón, no ocupa lugar, no cuenta como figura para separar ni soltar, y un escuadrón ajeno no puede pisarlo.

Cada jugador protege un huevo Pokémon (reemplaza a la fogata), con las manchas y el borde de su color. La imagen está solo en local; la versión pública muestra la fogata.

## Habilidades

Toda carta con «Habilidad» aparece en el menú contextual de su escuadrón; usarla es la acción principal y tiene su efecto visual. Las pasivas y las que esperan reglas figuran apagadas, con el motivo.

- **Mr. Mime (Chismes y Trastos):** con Mr. Mime en el hexágono del entrenador o pegado, la próxima invocación del turno cuesta un recurso menos, a elección. Usada desde el E, su acción queda como la de invocar.
- **Onix (Tail Whip):** trae a un Pokémon chico o mediano, amigo, enemigo o neutral, que esté a 2 o menos, a un hexágono libre pegado a Onix. Si iba con otros, forma un escuadrón nuevo de su dueño (hace falta un número libre).
- **Salazzle (Escurridizo):** ese turno puede entrar, moverse o salir de la montaña de a un hexágono, yendo solo y sin haber caminado antes. Puede terminar el turno adentro. La roca indestructible no se atraviesa.
- **Darkrai (Fear):** hasta el próximo turno de su dueño, los escuadrones ajenos con chicos o medianos no pueden caminar, teletransportarse ni separarse hacia los hexágonos pegados a Darkrai.
- **Graveler (pasiva):** su escuadrón admite otro chico de Alola y además otro chico de cualquier región.
- **Lilligant:** los demás Pokémon de Hisui de su escuadrón no ocupan lugar.
- **Psyduck (pasiva):** antes de moverse tira 1d4, una vez por turno; con un 4 no se mueve.

Las variantes regionales siguen contando para estas reglas aunque se jueguen con el Pokémon sin variante.

## Mazo de excavación y Guardianes

La carta robada al completar una excavación decide la loseta y su efecto; Sagrarios y Templos suman un Guardián. Detalle en `EXCAVATION.md`.
