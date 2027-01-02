# Preguntas abiertas

- Cantidad de jugadores y modo (hot-seat, contra IA).
- Recursos, costo de invocación y composición del mazo.
- Condición de victoria.
- Combate (interpretado al implementarlo, a confirmar):
  - Un refuerzo que pelea en un combate obligatorio ya cumple con el suyo; solo el que inicia un ataque voluntario gasta la acción.
  - Un huevo solo no obliga a combatir al empezar el turno ni suma como refuerzo.
  - Si gana un huevo solo, su dueño gana la EXP pero no las Superball.
  - Habilidades de combate: solo está aplicada «ataca primero».
- MTs y bayas: sus cartas, sus efectos y si ocupan lugar en la mochila (hoy no hay límite).
- Dirección de arte de las criaturas.
- Portales de aparición: la tirada se hace al empezar. Falta definir si se repite durante la partida. Confirmar que el hexágono de un portal abierto al excavar no puede caer sobre un huevo ni sobre alguien.
- Qué hace la habilidad de cada personaje y de qué tipo es (la muestra reparte los estados solo para verlos).
- Para qué se usan los iconos `trash.png`, `wings.png`, `cd.png` y los de bayas, que no figuran en la estructura de cartas de Pokémon.
- Estructura de las cartas que no son de Pokémon.
- Intercambio de carta por recurso: la carta va al descarte de su mazo (definido). Falta definir si hay un límite por turno.
- Invocación: ¿Dónde queda la carta mientras la criatura está en juego (hoy solo sale de la mano)?
- Habilidades de personaje: cómo se resuelven las de Sabrina y Blaine.
- Mano: ¿hay límite de cartas?
- Huevos al mover: el dueño puede pasar y pararse sobre el suyo. Confirmar si un enemigo puede pisarlo (hoy no).
- Acciones: clasificar en menor o principal el resto (Separar, Teletransportarse, Equipo Rocket, intercambiar carta, robar).
- Bloqueo: ¿Un bloqueado puede separarse o teletransportarse? (Hoy sí.) ¿Teletransportarse junto a un enemigo bloquea? (Hoy no.)
- Recursos: ¿cómo pasan las balls de un escuadrón a otro? ¿Qué escuadrones distintos del E las gastan y en qué?
- Ítems en el piso: cuáles son, cómo aparecen y qué pasa sin lugar en la mochila.
- Excavar / derrumbar: qué pasa al sepultar un escuadrón, los eventos de excavación y el avance de una casilla al terminar.
- Si otro escuadrón se une a uno que está excavando, hoy la excavación sigue.
- Línea de tiempo: qué pasa al llegar al último paso (hoy el marcador se queda ahí).
- Derrumbar: ¿cuenta un hexágono excavado que tiene un escuadrón encima? Hoy sí. ¿Lagos y fogatas? Hoy no cuentan.
- Gigantamax: qué hace y cómo se elige.
- EXP: para qué sirve (cómo se gana está en «Combate»).
- Excavar y derrumbar: ver «Por definir» en `md/EXCAVATION.md`.
- Línea de tiempo: ¿qué pasa al llegar al último paso (Dynamax)? ¿Tiene relación con la opción Gigantamax?
- Huevos: cómo se atacan y destruyen, y qué pasa con los escuadrones del jugador eliminado.


## Eventos

- Los textos y el efecto de cada evento (hay uno solo, repetido, sin efecto).
- Qué pasa con la carta resuelta (hoy sale de la partida).
- Si el reparto inicial y la aparición en los portales pueden sacar eventos (hoy no: se mezclan después).

## Habilidades del mazo Pokeball

Lo ya definido está en `GAME_VISION.md`. Por definir:

- Golbat: qué es «adjuntar» y el tamaño del icono de su texto (se cargó como grande).
- Fear: cuánto dura (hoy, hasta el próximo turno de su dueño) y si alcanza a los neutrales.
- Tail Whip y los demás: las reglas interpretadas al implementarlas.
- Psyduck dice «Spinda» y Darkrai «Nosepass» en el PDF; se cargó el nombre de la propia carta.
- Captura, bombas, hechizos y las habilidades de combate (salvo «ataca primero») están sin implementar.

## Guardianes

- **Movimiento de Kingler Gigamax:** la carta no trae el número. De momento se mueve 2.
