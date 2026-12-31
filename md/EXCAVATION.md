# Excavar y derrumbar: formas

Registro de la referencia que dio el autor (diciembre de 2026) para la mecánica de excavar y derrumbar, todavía sin implementar. Las mismas ocho formas valen para las dos acciones. Los puntos rojos de la referencia (acá ●) son los **puntos iniciales**; ○ es el resto de la forma.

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

## Roca indestructible

Algunos hexágonos de montaña no se pueden excavar ni derrumbar nunca (se ven negruzcos). No habilitan la opción **Excavar** y, cuando las formas se implementen, ninguna podrá incluirlos.

## Por definir

- Qué significa exactamente un punto inicial (qué relación tiene con el hexágono del escuadrón).
- Si las formas se pueden rotar o reflejar.
- Qué forma corresponde en cada caso (según la fuerza de excavación u otra cosa) y cuánto tarda.
- Qué pasa si la forma cruza lagos, fogatas, criaturas, terreno ya excavado (o sin excavar, al derrumbar) o el borde.
- Colapso y porcentaje de muerte (5% o 25%, se elige al configurar la partida).
