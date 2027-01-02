# Excavar y derrumbar: formas

Registro de la referencia que dio el autor (diciembre de 2026) para la mecánica de excavar y derrumbar, implementada en `src/domain/excavation.ts`. Las mismas ocho formas valen para las dos acciones. Los puntos rojos de la referencia (acá ●) son los **puntos iniciales**; ○ es el resto de la forma.

Las coordenadas son axiales `(q, r)` para hexágonos de punta hacia arriba, como las de `src/domain/hex.ts`, medidas desde el hexágono de más arriba a la izquierda. Cada forma se anota en la orientación de la referencia.

| Forma | Hexágonos | Puntos iniciales |
|---|---|---|
| Túnel | 3 | 2 |
| Gruta | 3 | 3 |
| Recodo | 3 | 3 |
| Antecámara | 4 | 4 |
| Sala del trono | 7 | 6 |
| Sagrario | 10 | 2 |
| Gran Corredor | 6 | 2 |
| Templo | 12 | 2 |

## Túnel

```
●
 ○
  ●
```

- Hexágonos: (0,0) (0,1) (0,2)
- Iniciales: (0,0) (0,2)

## Gruta

```
 ●
● ●
```

- Hexágonos: (0,0) (-1,1) (0,1)
- Iniciales: todos

## Recodo

```
● ●
   ●
```

- Hexágonos: (0,0) (1,0) (1,1)
- Iniciales: todos

## Antecámara

```
● ●
 ● ●
```

- Hexágonos: (0,0) (1,0) (0,1) (1,1)
- Iniciales: todos

## Sala del trono

```
 ● ●
● ○ ●
 ● ●
```

- Hexágonos: (0,0) (1,0) (-1,1) (0,1) (1,1) (-1,2) (0,2)
- Iniciales: todos menos el centro (0,1)

## Sagrario

```
 ● ○
○ ○ ○
 ○ ○ ○
  ○ ●
```

- Hexágonos: (0,0) (1,0) (-1,1) (0,1) (1,1) (-1,2) (0,2) (1,2) (-1,3) (0,3)
- Iniciales: (0,0) (0,3)

## Gran Corredor

```
●
 ○
  ○
   ○
    ○
     ●
```

- Hexágonos: (0,0) (0,1) (0,2) (0,3) (0,4) (0,5)
- Iniciales: (0,0) (0,5)

## Templo

```
●
 ○ ○
○ ○ ○
 ○ ○ ○
  ○ ○
     ●
```

- Hexágonos: (0,0) (0,1) (1,1) (-1,2) (0,2) (1,2) (-1,3) (0,3) (1,3) (-1,4) (0,4) (0,5)
- Iniciales: (0,0) (0,5)

## Portal nuevo

El **Templo**, el **Sagrario** y la **Sala del trono** traen un portal de aparición (la X): al colocarlos **excavando**, ese hexágono pasa a ser un portal, sin número. Derrumbando no crean nada.

| Forma | Hexágono del portal |
|---|---|
| Sala del trono | (0,1), el centro |
| Sagrario | (0,2) |
| Templo | (0,3) |

- El Sagrario y el Templo cubren lo mismo al darlos vuelta, pero el portal cambia de lugar: girar permite elegirlo.
- El portal no puede caer sobre un huevo ni sobre un hexágono ocupado. Sobre un portal que ya estaba no se abre otro.
- Al crearse no hace tirada de aparición.
- El portal nuevo se comporta como los demás: se atraviesa, nadie queda encima y no se derrumba.

## Roca indestructible

Algunos hexágonos de montaña no se pueden excavar ni derrumbar nunca (se ven negruzcos). No habilitan la opción **Excavar** y, cuando las formas se implementen, ninguna podrá incluirlos.

## Reglas mientras se trabaja

- Solo excavan escuadrones con poder de excavación.
- Empezada la excavación o el derrumbe, el escuadrón no hace otra acción ni se mueve hasta completarlo.
- Si ya trabajó en el turno, ninguna figura puede irse. Si no, pueden irse, dejando al menos una con excavación.
- Si es atacado y sobrevive, continúa normalmente.
- Colocada la loseta, el escuadrón puede moverse una casilla al área nueva (sin implementar).

## Definido

- Punto inicial: el que se apoya junto al escuadrón (sobre montaña al excavar, sobre terreno excavado al derrumbar).
- Las formas se giran, no se reflejan. El jugador elige dónde colocarla.
- La forma la dice la carta del mazo de excavación, también al derrumbar. Empezar deja 3 tiempos y con poder 4 o más es inmediato.

## Por definir

- Qué pasa con una escuadra sepultada por un derrumbe (regla prevista: dado de 12 caras, con un 1 muere toda). Hoy queda donde está, sobre la montaña.
- Efectos pendientes del mazo: ver «Mazo de excavación».
- Qué pasa si la forma que salió no entra (hoy se pierde).
- Colapso y porcentaje de muerte (5% o 25%, se elige al configurar la partida).

## Mazo de excavación

`src/domain/excavationDeck.ts`, cargado de la planilla del autor (41 cartas). Al completarse un trabajo se roba una carta. **Excavando** dice la forma de la loseta y qué pasa; **derrumbando** solo la forma (el texto se ignora), pero los eventos Unown que salgan cuentan igual.

| Forma | Cartas | Al excavar |
|---|---|---|
| Túnel | 12 | 8 tirada de aparición; 3 balls (una de cada); 1 carta |
| Recodo | 4 | 3 balls (una de cada); 1 carta |
| Gruta, Antecámara, Gran Corredor | 4 de cada una | tirada de aparición |
| Sala del trono | 2 | tirada de aparición: la carta al portal |
| Sagrario, Templo | 2 de cada una | Guardián en el portal y 2 o 3 tiradas de aparición |
| Evento Unown | 7 | se encola (marco marrón) y se roba otra carta |

- **Balls (cartas de Recodo y Túnel):** 1d4, van al escuadrón excavador.
- **Carta (Recodo y Túnel):** 1d4 elige el mazo; queda de neutral en el hexágono libre de la loseta más lejano de los excavadores.
- **Tirada de aparición:** el mismo 2d4 de los portales. Las balls van al escuadrón excavador y la carta al hexágono libre más lejano de la loseta. Los eventos robados se ignoran.
- **Sagrario y Templo:** el portal queda lo más lejos posible de los excavadores y encima sale un Guardián al azar, sin repetir, con borde rosa. En sus tiradas las balls quedan en el portal; las cartas se suman al Guardián si entran y, si no, quedan al lado.
- Los dados son del color de quien excava.
- Provisorio: agotado el mazo se vuelve a mezclar entero; si la forma no entra, la carta se pierde.

### Eventos de excavación

Se resuelven en orden al final del turno (`src/domain/excavationEffects.ts`).

| Evento | Cómo se aplica |
|---|---|
| Dos losetas | Se roban dos formas y se colocan en cualquier montaña pegada a terreno excavado. Solo la forma (y su portal), sin tiradas ni Guardián. |
| Dos del descarte | Quien excavó elige dos cartas de cualquier descarte. |
| Marcha de neutrales | Cada neutral gasta su movimiento hacia el Portal 1; frena junto a un escuadrón de jugador y queda el combate. |
| Pokémon a 2 espacios | Sale del mazo Pokeball; los excavadores huyen lo más lejos posible con todo su movimiento. |
| Aparición en todos los portales | Una tirada por portal, incluidos el central y los abiertos al excavar. |
| Portal más cercano | Una tirada en el portal más cercano en línea recta. |
| Loseta junto a un portal | 1d4; la loseta apoya un punto inicial a esa distancia exacta de un portal numerado o de Sala del trono. |

### Guardianes

`src/domain/guardians.ts`: cinco cartas Gigamax sin coste de invocación. Ilustraciones en `public/sprites/guardianes/` (fuera de git).

| Guardián | Tamaño | MOV | Alcance |
|---|---|---|---|
| Gengar | grande | 3 | magia 2 |
| Snorlax | mediano | 2 | magia 2 |
| Kingler | mediano | 2 (provisorio) | magia 1 |
| Centiskorch | mediano | 3 | rango 2 |
| Garbodor | grande | 3 | magia 2 |

Sus habilidades están en la carta pero todavía no se aplican.

## Efecto visual

Al colocar la loseta se levanta polvo en cada hexágono que ocupa, tiembla la pantalla y los tiles que cambian se funden del viejo al nuevo.
