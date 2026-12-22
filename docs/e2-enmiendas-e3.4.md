# Enmiendas a E2 surgidas en E3.4 (Constructor)

**Fecha:** 2026-12-22

**Documentos enmendados:** `docs/e2-diseno-motor.md` (E2 v0.6), `docs/e2-enmiendas-e3.1.md`, `docs/e2-enmiendas-e3.2.md` y `docs/e2-enmiendas-e3.3.md`. Ninguno se modifica.

**Aprobación:** Mariano, 2026-12-22, sobre `docs/revision/propuesta-e3.4.md`. Aprobó DCO-1, DCO-2 y DCO-3, todas en la opción A, y las condiciones técnicas de la propuesta (§2 y §8).

Este documento se lee junto con los anteriores. Donde difieran, vale esta enmienda.

| # | Sección | Origen |
|---|---|---|
| O-1 | §7, fila E3.4 de la hoja de ruta (**corrección K-1**) | DCO-1 |
| O-2 | §2.3, palabras excluidas a propósito | DCO-2 |
| O-3 | §2.3, visibilidad | DCO-3 |
| O-4 | §2.3, entrada, normalización y orden de verificación | Propuesta §2.2 y §2.3 |
| O-5 | §2.3, largo, `letrasPermitidas` y cantidad de soluciones | Propuesta §2.1, §2.3 y §2.5 |
| O-6 | §1.8, contenido válido del Constructor | Propuesta §2.1 |
| O-7 | §2.3, palabras mostradas sin tilde (limitación L-1) | Propuesta §6 |
| O-8 | §5.4, pruebas nuevas CO-13 a CO-24 | Propuesta §5 |

---

## O-1. Corrección K-1: origen de `fueraDeLista` (§7, fila E3.4)

Donde la fila E3.4 dice «conjunto fuera de lista (R-8) agregado al formato de contenido» y nombra como archivos `content/schema/types.ts` y el validador, pasa a decir:

> **E3.4 Constructor.** Reglas, validación, vista, clasificación de resultados y replay con coherencia específica. El motor recibe el esquema 1 tal como está (`letras`, `central`, `lista`, `fueraDeLista`). **E1 no se modifica:** ni sus tipos, ni el validador, ni el contenido. Archivos: `disciplinas/constructor/`. Aceptación: CO-1 a CO-24. La muestra del 04/01 sigue validando con el mismo reporte.

**La responsabilidad de calcular `fueraDeLista` pasa al adaptador de E3.8** (`contenido/adaptador`). Al construir la definición de un día, el adaptador debe:

1. **Copiar `lista` de las `soluciones` editoriales aprobadas.** Nunca debe derivar las soluciones del diccionario ni de todas las palabras que se pueden formar con el panel. Que una palabra exista en el léxico no la convierte en solución.
2. **Calcular `fueraDeLista` a partir del diccionario.** Son todas las palabras que se pueden formar (al menos 4 letras, con la central y solo con letras del panel) y que no están en `lista`. Se incluyen las `excluidas` (O-2). Conviene usar el mismo criterio que E1 usa para `posibles` (`tools/content/validator.ts`) y comprobar con una prueba que los dos dan lo mismo.
3. **No guardar en git ni en E1 ninguna lista derivada del diccionario.** El conjunto se calcula cuando se construye la definición.

Hasta que exista el adaptador, la muestra del 04/01 no se puede jugar directamente en el motor. Eso no justifica modificar E1.

## O-2. Palabras excluidas a propósito (§2.3)

Las `excluidas` de E1 (por ejemplo `pito`, `pepe` o `piola`) existen en el léxico. Por eso van en `fueraDeLista`, y el juego responde `FUERA_DE_LISTA`: «Existe, pero no está en la lista de hoy».

- La respuesta es indistinguible de la de cualquier otra palabra fuera de lista.
- No existe un código `BLOQUEADA`, y nunca se responde `NO_EXISTE` a una palabra que existe.
- El `motivo` y la `nota` de E1 nunca llegan al motor.
- No genera eventos, no da puntos y no penaliza.

## O-3. Visibilidad (§2.3)

Donde dice «Nunca las pendientes, ni durante ni al final en competitivo», pasa a decir:

> Nunca las pendientes, ni durante la partida ni al final, **en diaria y en práctica por igual**. Tampoco `fueraDeLista` ni su tamaño, las excluidas ni sus motivos, ni ningún dato derivado de las pendientes. La vista `completa` (interna) agrega `pendientes`.

## O-4. Entrada, normalización y orden (§2.3)

- **Forma de la acción.** La acción es exactamente `{ palabra: <cadena> }`.
- **Normalización.** La forma que se compara es `normalizar(palabra.trim())`: ignora mayúsculas, tildes y diéresis, y mantiene la ñ como letra distinta. El largo se cuenta en letras (code points).
- **Orden de verificación:**

| Orden | Condición | Código |
|---|---|---|
| 0 | La acción está mal formada | `ACCION_INVALIDA` |
| 1 | Menos de `largoMinimo` letras | `MUY_CORTA` |
| 2 | No contiene la letra central | `FALTA_CENTRAL` |
| 3 | Usa un carácter que no está en el panel (incluye espacios internos, guiones y dígitos) | `LETRA_FUERA` |
| 4 | Ya fue encontrada | `YA_ENCONTRADA` |
| 5 | Está en la lista | `PALABRA_ENCONTRADA` |
| 6 | Está en `fueraDeLista` | `FUERA_DE_LISTA` |
| 7 | Ninguna de las anteriores | `NO_EXISTE` |

Todos los rechazos (pasos 0 a 4, 6 y 7) son del tipo 1: no modifican la partida, no generan eventos, no dan puntos y no penalizan.

## O-5. Largo, `letrasPermitidas` y cantidad de soluciones (§2.3)

- **No hay largo máximo.** E2 no lo establece.
- **El mínimo de 4 letras es una constante única** (`LARGO_MINIMO`). La usan los parámetros oficiales y la validación del contenido.
- **El motor no expone `letrasPermitidas`.** Es lo mismo que `letras`.
- **El motor no verifica la cantidad de soluciones (20 a 30).** Es una regla editorial de E1. El motor exige una lista no vacía y la respeta tal como viene: no agrega palabras.

## O-6. Contenido válido del Constructor (§1.8)

Si no se cumple alguna de estas condiciones, la partida no se crea y se devuelve `ERROR_CONTENIDO`:

- **Panel.** `letras` tiene 7 letras distintas. Cada una es una sola letra de `a` a `z` o `ñ`, ya normalizada.
- **Central.** `central` es una de las `letras`.
- **Lista.** `lista` no está vacía.
- **Palabras.** Cada palabra de `lista` y de `fueraDeLista` está normalizada, tiene al menos 4 letras, contiene la central y usa solo letras del panel.
- **Sin solapamiento.** Ninguna palabra está en los dos conjuntos.

`fueraDeLista` puede estar vacío.

## O-7. Limitación L-1: palabras sin tilde (§2.3)

Como `lista` está normalizada, las palabras encontradas se muestran sin tilde. Esta limitación se acepta por ahora. No se modifica E1 ni el esquema 1 para resolverla.

## O-8. Pruebas nuevas (§5.4)

Se agregan CO-13 a CO-24, según `docs/revision/propuesta-e3.4.md` §5.

En CO-21, la práctica se compara con la diaria según O-3. En CO-18, la palabra bloqueada es la de O-2.
