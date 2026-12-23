# Enmiendas a E2 surgidas en E3.5 (Contrarreloj)

**Fecha:** 2026-12-23

**Documentos enmendados:** `docs/e2-diseno-motor.md` (E2 v0.6), `docs/e2-enmiendas-e3.1.md`, `docs/e2-enmiendas-e3.2.md`, `docs/e2-enmiendas-e3.3.md` y `docs/e2-enmiendas-e3.4.md`. Ninguno se modifica.

**Aprobación:** Mariano, 2026-12-23, sobre `docs/revision/propuesta-e3.5.md` (revisión 5). Aprobó DCR-1 a DCR-9, K-1 A y K-2 A, y la regla de contenido del anagrama desordenado.

Este documento se lee junto con los anteriores. Donde difieran, vale esta enmienda.

| # | Sección | Origen |
|---|---|---|
| T-1 | §5.5, CR-11 (**corrección K-1**) | K-1 A |
| T-2 | §7, fila E3.5, y §1.8: correspondencia entre E1 y el esquema 1 | K-2 A |
| T-3 | §1.8, contenido válido del Contrarreloj | Propuesta §2.2, DCR-3, DCR-4, DCR-5 y regla del anagrama desordenado |
| T-4 | §2.4, acción, comparación y orden de verificación | Propuesta §2.3 y DCR-4 |
| T-5 | §2.4, pasar sin responder | DCR-7 |
| T-6 | §2.4, fin e invariante de integridad | DCR-8 |
| T-7 | §2.4, visibilidad | DCR-1, DCR-6 y DCR-9 |
| T-8 | §6.2, P-12: mínimo de ejercicios | DCR-2 |
| T-9 | §5.5, pruebas nuevas CR-12 a CR-27 | Propuesta §5 |

---

## T-1. Corrección K-1: el texto de ayuda en CR-11 (§5.5)

Donde CR-11 dice «cambiar un texto de ayuda no la cambia», pasa a decir:

> **CR-11. Campos de la huella:** cambiar una respuesta, una opción, el orden de las opciones, el orden de los ejercicios, un enunciado o una dificultad cambia la huella. **Un texto de ayuda (`explicacion`) en la definición da `ERROR_CONTENIDO`**, porque el esquema 1 no lo prevé.

La propiedad «la ayuda no cambia la huella» pasa a E3.8: el adaptador descarta `explicacion` antes de armar la definición, y se prueba en IN-2. El esquema 1 no cambia. La explicación nunca llega al motor (DCR-1).

## T-2. Correspondencia entre E1 y el esquema 1 (K-2)

E1 no se modifica. El adaptador de E3.8 traduce cada ejercicio así:

| Tipo E1 | `enunciado` | `opciones` | Lo que no llega al motor |
|---|---|---|---|
| `anagrama` | `letras` | `[]` | — |
| `intrusa` | `""`: la consigna la pone la interfaz (DCR-3) | `opciones`, sin cambios (DCR-4) | `explicacion` (T-1) |
| `definicion` | `definicion` | `opciones`, sin cambios | — |
| `asociacion` | `pista` | `opciones`, sin cambios | — |

Hasta que exista el adaptador, la muestra del 04/01 no se puede jugar directamente en el motor. Eso no justifica modificar E1.

## T-3. Contenido válido del Contrarreloj (§1.8)

Si no se cumple alguna de estas condiciones, la partida no se crea y se devuelve `ERROR_CONTENIDO`:

- **Ejercicios.** Hay al menos 1 ejercicio, y cada `tipo` es `anagrama`, `intrusa`, `definicion` o `asociacion`.
- **Anagrama.** `opciones` está vacía; `enunciado` y `respuesta` no están vacíos; normalizados con `normalizar`, tienen las mismas letras en las mismas cantidades (la ñ es distinta de la n); y **normalizados no son iguales**: el anagrama está desordenado.
- **Los otros tres tipos.** Hay al menos 2 opciones (DCR-5); ninguna se repite al compararlas en NFC (DCR-4); la `respuesta` es una de ellas, en NFC. En `definicion` y `asociacion` el `enunciado` no está vacío; en `intrusa` es exactamente `""` (DCR-3).

**Capas.** `verificarContenido` corre antes de la huella. Revisa el tipo solo de los campos que lee (`ejercicios`, cada ejercicio, `tipo`, `enunciado`, `opciones` y sus elementos, `respuesta`) y nunca lanza una excepción: ante una entrada mal formada devuelve un motivo que nombra el campo y la posición. La huella (esquema 1) rechaza después el resto: `dificultad` no entera o ausente y los campos no previstos. Los dos caminos dan `ERROR_CONTENIDO`.

**El motor no verifica** lo que es editorial y sigue en E1: al menos 3 opciones, que no haya otra solución frecuente, que la dificultad no baje y que haya al menos 20 ejercicios. E1 conserva su propia regla del anagrama desordenado.

## T-4. Acción, comparación y orden de verificación (§2.4)

La acción es exactamente `{ indice: <entero ≥ 0>, respuesta: <cadena> }`.

| Orden | Condición | Código | Tipo |
|---|---|---|---|
| 0 | La acción está mal formada | `ACCION_INVALIDA` | Rechazada |
| 1 | `indice` no es el del ejercicio actual, o no hay ejercicio actual (T-6) | `FUERA_DE_TURNO` | Rechazada |
| 2a | Con opciones: `respuesta` no coincide en NFC con ninguna opción | `OPCION_INVALIDA` | Rechazada |
| 2b | Anagrama: `normalizar(respuesta.trim())` no tiene las mismas letras que el enunciado | `LETRAS_INCORRECTAS` (P-9) | Rechazada |
| 3 | La respuesta es correcta | `ACIERTO` | Con puntos; en el último ejercicio, finalizadora `sin-ejercicios` puntuable |
| 4 | La respuesta es incorrecta | `FALLO` | Sin puntos; en el último ejercicio, finalizadora `sin-ejercicios` no puntuable |

- **Con opciones:** la respuesta es correcta si `respuesta.normalize("NFC") === respuestaEditorial.normalize("NFC")`. Mayúsculas, tildes y espacios importan.
- **Anagrama:** es correcta si `normalizar(respuesta.trim()) === normalizar(respuestaEditorial)`. Otra palabra con las mismas letras es `FALLO` (P-11).
- Ningún rechazo modifica la partida ni genera eventos (R-13). `ACCION_INVALIDA` se agrega a la tabla de §2.4, que no lo listaba.

## T-5. Pasar sin responder (DCR-7)

No hay acción de pasar. Se avanza con un fallo: tocando una opción incorrecta o reenviando las letras del anagrama sin cambios. Que las letras sin cambios no sean la respuesta lo garantiza el motor con T-3.

## T-6. Fin e invariante de integridad (DCR-8)

- Al responder el último ejercicio, la partida termina en esa misma acción por `sin-ejercicios` (P-12): la respuesta y el fin son consecutivos y tienen el mismo `en`.
- **Invariante:** si la partida está en curso, hay un ejercicio actual (`actual < ejercicios.length`). El motor no extiende la duración ni repite o inventa ejercicios.
- **Guarda defensiva:** si una partida manipulada queda en curso sin ejercicio actual, toda acción bien formada da `FUERA_DE_TURNO` sin cambios, y `reconstruir` con esa caché da `CACHE_DISTINTA`.

## T-7. Visibilidad (DCR-1, DCR-6 y DCR-9)

- **Vista pública:** `actual` (`{ indice, tipo, enunciado, opciones }` o `null`), `aciertos`, `fallos` y `total`. **Vista completa** (interna): agrega `respuestas`.
- **`actual` es `null` salvo con la partida en curso:** antes de iniciar, al terminar por tiempo o por `sin-ejercicios`, y con la partida vencida sin sincronizar (la vista proyecta el cierre sin modificar la partida). En curso, `indice` empieza en 0. La proyección decide por el `ciclo` que recibe.
- **Nunca se muestra** la respuesta correcta, ni después de responder ni al terminar, en diaria y en práctica por igual. Lo único que se informa es el código `ACIERTO` o `FALLO`. La respuesta correcta solo puede aparecer como una más de las opciones del ejercicio en curso, sin nada que la distinga.

## T-8. Mínimo de ejercicios (P-12, DCR-2)

Donde P-12 dice «el contenido garantiza el mínimo», se aclara que hoy es un **aviso editorial** de E1, no una garantía. E1 no cambia y el mínimo queda para E4. La garantía técnica del motor es la de T-6.

## T-9. Pruebas nuevas (§5.5)

Se agregan CR-12 a CR-27 y se amplían CR-1 a CR-11, según `docs/revision/propuesta-e3.5.md` (revisión 5) §5. CR-11 queda según T-1.
