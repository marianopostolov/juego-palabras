# Enmiendas a E2 surgidas en E3.1

**Fecha:** 2026-12-22 · **Documento enmendado:** `docs/e2-diseno-motor.md` (E2 v0.6, aprobado), que **no se modifica**. · **Aprobación:** Mariano, revisión de las desviaciones de E3.1 (2026-12-22).

Este documento se lee junto con E2 v0.6. Donde los dos difieren, vale lo que dice esta enmienda. Cada enmienda indica la sección de E2 que reemplaza o completa.

| # | Sección de E2 | Origen |
|---|---|---|
| A-1 | §4.2 Representación | D-1 |
| A-2 | §1.4 `reconstruir` | D-2 |
| A-3 | §1.4 `crearPartida` | D-3 |
| A-4 | §1.5 Clasificación (fila "Todas") | D-4 |
| A-5 | §1.4 `vista`, contrato de puntuación | D-5 |
| A-6 | §1.4 Verificaciones de `reconstruir` | D-6 |
| A-7 | §1.4 Verificaciones y §5.1 NU-22 (a) | D-7 |
| A-8 | §5.1 Plan de pruebas: NU-24 | D-5 |
| A-9 | §1.8 Huella del léxico | D-9 |
| A-10 | §4.2: errata | Revisión |

---

## A-1. Partida en memoria y estado derivado (§4.2)

Se agrega, después de la tabla de §4.2:

> La partida **en memoria** es `{ cabecera, eventos, estado }`. `estado` es derivado: `f(definición, cabecera, eventos)`, y contiene la copia del contenido que necesita la disciplina. **No es fuente de verdad.**
>
> Lo que se persiste es `{ cabecera, eventos }` y, de forma opcional, `estado` como caché. Para recuperar una partida se obtiene la definición por `cabecera.contenidoId` y se llama a `reconstruir`. Nada depende de conservar el estado en memoria.
>
> Con backend, la caché no viaja nunca al cliente, porque incluye contenido: al cliente solo llega `vista`.

## A-2. Firma de `reconstruir` (§1.4)

Reemplaza la firma `reconstruir(definicion, cabecera, eventos)` por:

> `reconstruir(definicion, cabecera, eventos, estadoGuardado?)`. El 4.º parámetro es opcional y es la caché persistida. Si llega, se compara en la última verificación (`CACHE_DISTINTA`). Si no llega, esa verificación no se hace.

## A-3. Firma de `crearPartida` (§1.4)

Reemplaza `crearPartida(definicion, contexto, parametros, ahora)` por:

> `crearPartida(definicion, contexto, parametros, id)`. El `id` lo da quien llama (la interfaz en el prototipo, el servidor con backend), porque el motor no genera azar (R-1). Se quita `ahora`: la cabecera no guarda la fecha de creación, así que el parámetro no tenía efecto.

## A-4. `TIEMPO_INVALIDO` (§1.5)

En la tabla "Clasificación por disciplina", fila "Todas", columna "Rechazada", se agrega:

> `TIEMPO_INVALIDO`: la acción llega con un `ahora` anterior al momento del último evento (por ejemplo, un reloj que retrocede). Se rechaza sin modificar la partida. Así, `aplicar` nunca produce una lista que `reconstruir` rechazaría con `TIEMPO_FUERA_DE_ORDEN`.

## A-5. Puntos asegurados en `vista` (§1.4)

En la fila de `vista` de §1.4, donde dice "puntos asegurados", se precisa:

> `vista.puntosAsegurados: number | null`, siempre presente. Es `null` mientras la versión de puntuación de la partida no tenga fórmula registrada. Nunca vale 0 por defecto.
>
> Las fórmulas se registran aparte de las reglas (R-7): `crearNucleo(disciplinas, puntuaciones = [])`, donde cada puntuación declara `{ disciplina, version, asegurados(cabecera, eventos) }` y devuelve un entero entre 0 y 1000. Un valor fuera de rango es un error de programación.
>
> Los puntos se calculan sobre la partida sincronizada, así que V-2 también incluye los puntos. Hasta E3.6b, ninguna disciplina real registra una fórmula. E3.6b solo registra funciones y no cambia la forma de `vista` ni de `crearNucleo`.

## A-6. Evento mal formado (§1.4, verificaciones de `reconstruir`)

Se agrega una fila entre "La huella recalculada coincide con la original" y "`secuencia` empieza en 1":

> | Cada evento tiene la estructura de su tipo (`inicio`, `accion` o `fin`), con `secuencia` y `en` enteros y los datos que corresponden | `EVENTO_NO_VALIDO` | Genérica | E3.1 |

## A-7. Finalizadora y fin, y NU-22 (a)

**§1.4, fila "Acción finalizadora y su fin, consecutivos", condición (a).** Donde dice "(a) Lo precede inmediatamente una acción del jugador: si la acción tiene `secuencia` n, el fin tiene n + 1", pasa a decir:

> (a) El evento inmediatamente anterior en la lista es una acción del jugador. La continuidad de `secuencia` entre los dos ya la garantiza `SECUENCIA_ROTA`, que se verifica antes.

**§5.1, NU-22 (a).** Donde dice "(a) un fin por regla con un hueco de `secuencia` respecto de la acción da `CIERRE_INVALIDO`", pasa a decir:

> (a) Un hueco de `secuencia` entre la acción finalizadora y su fin da `SECUENCIA_ROTA`, porque esa verificación va antes en el orden de §1.4. No llega a la verificación del cierre.

El código ya no tiene la rama que verificaba ese hueco dentro de la verificación del cierre, porque no se podía alcanzar.

## A-8. NU-24 (§5.1)

Se agrega a la tabla del núcleo:

> | NU-24 | **Puntos asegurados sin fórmulas reales:**<br>• Sin puntuación registrada, `vista.puntosAsegurados` existe y vale `null`.<br>• Con una puntuación de prueba (solo en pruebas), coinciden `vista`, la vista del resultado de `aplicar` y la partida reconstruida.<br>• V-2 incluye los puntos.<br>• Un valor fuera de 0..1000 o no entero es un error.<br>• No se puede registrar dos veces la misma (disciplina, versión). | Unitaria |

## A-9. Huella del léxico (§1.8)

Se agrega al apartado "Huella del léxico":

> La implementación de referencia es `huellaLexico`, en `contenido/huella`. Cuando se implemente R-12, `tools/dictionary` debe importarla desde TypeScript, en lugar de reimplementar el algoritmo.

## A-10. Errata de §4.2

Arriba de la tabla de §4.2 quedó un encabezado de tabla suelto (`| Campo | Contenido |` y `|---|---|`), resto de una versión anterior. No tiene contenido y debe ignorarse.

---

**Detalle de implementación que no enmienda E2 (D-8):** en el orden de los grupos de Conexiones, un grupo sin `ids` no tiene `ids[0]` con qué desempatar. La comparación lo trata como empate, y el empate se rechaza como cualquier elemento repetido (`ERROR_CONTENIDO`). No es una regla de orden nueva. Un grupo vacío con un nivel que no se repite pasa la huella, porque es determinista. Las cantidades (4 grupos de 4) las verifica Conexiones al crear la partida (CX-11, E3.3).
