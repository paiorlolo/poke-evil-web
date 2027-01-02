# Estructura de las cartas

Referencia permanente. Acá se define cómo se compone cada carta; los valores de cada mazo los pasa el autor aparte.
Iconos originales: `E:\Workspaces\Workspace_Illustrator\Cave Evil - Pokemon Cards\Icons`.
Código: tipos y cartas en `src/domain/cards.ts`, dibujo en `src/ui/PokemonCardView.tsx`.

## Cartas de Pokémon

### Color y mazo

Cada carta usa un color más blanco. El color indica el mazo, y el icono de la esquina inferior izquierda lo repite.

| Mazo | Color | Icono | Archivo original |
|---|---|---|---|
| Pokeball | rojo | pokeball | `pokeball_1.png` |
| Superball | azul | superball | `great-ball.png` |
| Ultraball | amarillo | ultraball | `ultraball.png` |
| Masterball | violeta | masterball | `master-ball.png` |

### Disposición (de arriba hacia abajo)

1. **Nombre** (arriba izquierda), en una cabecera de color de lado a lado.
2. **Tamaño** (arriba derecha, en la misma cabecera): silueta, sin número, nunca vacío. Ínfimo (Caterpie), chico (Sandshrew), mediano (Machoke), grande (Dragonite), con alto proporcional al tamaño.
3. **Coste de invocación** (centrado, debajo de la cabecera, dentro de una cápsula gris que lo separa del hexágono) en pokeball, superball y ultraball. Cada ball tiene posición fija; el tipo sin coste no muestra número ni icono y su lugar queda en blanco.
4. **Hexágono** (punta arriba, vértices redondeados) con la imagen del Pokémon y un atributo por lado, con el número arriba de la sigla.
5. **Franja de capacidades:** seis lugares fijos; las que el Pokémon no tiene quedan en gris.
6. **Habilidad** en un recuadro gris. Las siglas de atributos van en su color.
7. **Pie:** ball del mazo a la izquierda, con margen arriba y abajo; keywords a la derecha.

### Capacidades (en este orden)

| | Dato | Icono | Número | ¿Puede faltar? |
|---|---|---|---|---|
| a | Movimiento | huellas (`paws.png`) | cantidad de movimiento | No |
| b | Ítems que puede cargar | mochila (`backpack.png`) | cantidad | Sí |
| c | Ítems que puede usar | dedo (`Sin título-6.png`) | cantidad | Sí |
| d | Ataque a rango, o efecto de magia a distancia | diana (`Target-icon.png`) o mano arrojando un poder (`casting_hand.png`) | rango | Sí |
| e | Puede usar magia | disco (`cd-play.png`) | sin número | Sí |
| f | Puede excavar | pico (`pickaxe.png`) | fuerza de excavación | Sí |

### Atributos

| Posición | Sigla | Atributo | Color |
|---|---|---|---|
| arriba izquierda | ATQ | Ataque | rojo |
| arriba derecha | VIT | Vitalidad | naranja |
| derecha | DEF ESP | Defensa especial | ámbar |
| abajo derecha | VEL | Velocidad | verde |
| abajo izquierda | DEF | Defensa | azul |
| izquierda | ATQ ESP | Ataque especial | violeta |

## Starters y personajes

Usan el marco negro. Los starters no tienen la ball de mazo abajo a la izquierda ni habilidad («- sin habilidad -»). Los personajes usan la diagramación elegida, sin coste, con su medalla en el lugar de la ball (`src/ui/TrainerCard.tsx`).

## Carga de datos

El mazo Pokeball está en `src/domain/pokeballCards.ts`, tomado del PDF del autor. Las variantes regionales (Alola, Hisui) quedan marcadas con `region` y por ahora se juegan con el Pokémon sin variante. Los iconos que una habilidad intercala en el texto se escriben `{chico}`, `{mediano}`, `{grande}` o `{superball}`.

Una planilla con una fila por carta; columnas en `md/cards_template.csv`. Las celdas vacías son capacidades ausentes o costes que no se muestran.

## En la mano

Las cartas asoman por el borde inferior de la pantalla; al pasar el mouse se ven enteras en el centro.

## Diagramación inicial

En Configuración se elige entre la disposición de arriba (`nuevo`, la predeterminada) y la inicial del autor (`inicial`, en `src/ui/PokemonCardClassic.tsx`): siete viñetas arriba (las seis capacidades y el tamaño), nombre, hexágono con atributos, habilidad y coste abajo. La información es la misma.

## Carta de evento

Es la única apaisada: sale de pie, como las demás, y gira 90 grados a la derecha (`src/ui/EventCardView.tsx`).

1. **Borde** del color del mazo del que salió.
2. **Fondo:** `background.png` de `E:\Workspaces\Workspace_Illustrator\Cave Evil - Pokemon Cards\`, girado con la carta.
3. **Título** arriba: siempre «Evento Unown».
4. **Ilustración** al centro: un Unown al azar de la carpeta `Unown` (28 formas).
5. **Texto** del evento abajo, en un recuadro gris claro.

Encolada se ve como un cuadrado con la ilustración del Unown y el reborde del color del mazo. El arte va en `public/events/` (ignorada por git); la versión publicada muestra la carta sin imágenes.

## Tipografía

El nombre de la carta usa «Pokemon Solid» (`public/fonts/pokemon-solid.ttf`, fuera de git como el arte: sin ella se ve la fuente del sistema).

Otras fuentes de la interfaz, también en `public/fonts/` y fuera de git (las de Steven Colling tienen licencia que no permite redistribuirlas sueltas): «Pokemon Solid» en la carta de evento y los nombres de jugador; «Honeyblot Caps» en los recursos del mapa, cartas en mano, EXP, el marcador del mapa y los identificadores de escuadrón; «Honey Pigeon» en popups y botones y, en mayúsculas, en «Eventos» y el título del detalle de escuadrón.

## Conversión de tags de Cave Evil

Correspondencia entre los tags originales de Cave Evil y los de esta versión Pokémon. Al adaptar material del original se usa la columna «Pokémon».

| Cave Evil | Pokémon |
|---|---|
| Animal | Miedoso |
| Antiguo | Agitado |
| Demonio | Audaz |
| Fantasma | Tímido |
| Geo | Dócil |
| Gore | Alocado |
| Hongo | Raro |
| Humanoide | Alegre |
| Insectoide | Osado |
| Necro | Pícaro |
| No Muerto | Ingenuo |
| Puerco | Amable |
| Reptil | Fuerte |
| Sombra | Serio |

## Guardianes

Gigamax de los Sagrarios y Templos: **sin la sección de coste**, como el huevo y los entrenadores. Abajo a la izquierda llevan el ícono Dynamax en lugar de la ball del mazo.
