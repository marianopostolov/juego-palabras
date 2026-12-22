# Enmiendas a E2 surgidas en E3.3 (Conexiones)

**Fecha:** 2026-12-22 · **Documentos enmendados:** `docs/e2-diseno-motor.md` (E2 v0.6), `docs/e2-enmiendas-e3.1.md` y `docs/e2-enmiendas-e3.2.md`. Ninguno se modifica. · **Aprobación:** Mariano, 2026-12-22, sobre `docs/revision/propuesta-e3.3.md`: DC-1, DC-2, DC-5 y DC-6, más DC-3, DC-4 y DC-7 con su valor por defecto.

Este documento se lee junto con los anteriores. Donde difieran, vale lo que dice esta enmienda.

| # | Sección | Origen |
|---|---|---|
| C-1 | §2.2, "se revela la categoría" | DC-1 |
| C-2 | §1.8, `palabras[].id` | DC-2 |
| C-3 | §5.3, CX-15, y §5.7, IN-2 | Contradicción C-4 de la propuesta |
| C-4 | §1.5, fila de Conexiones | DC-3, DC-4 |
| C-5 | §2.2, visibilidad | DC-5 |
| C-6 | §2.2, P-6, generación de `ordenGrilla` | DC-7 |
| C-7 | §2.2, señuelos y grupos alternativos | DC-6 |
| C-8 | §5.3, contenido válido (CX-11) y pruebas nuevas CX-16 a CX-24 | Propuesta §6 |

---

## C-1. Categoría al resolver (§2.2)

Donde dice "se resuelve, se revela la categoría", pasa a decir:

> Se resuelve el grupo. La vista del motor entrega el `nivel` de cada grupo resuelto. La **interfaz** asocia ese nivel con el nombre de la categoría, que toma del contenido editorial. Con backend, ese trabajo lo hace el servidor, y solo para los grupos resueltos.

El motor no contiene nombres de categoría, textos editoriales ni metadatos. No cambian ni la definición del motor ni el esquema 1. Los niveles son únicos (1 a 4), así que el nivel identifica la categoría.

## C-2. Identificador de cada palabra (§1.8)

Se agrega a la fila de Conexiones de §1.8:

> El `id` de cada palabra es su **forma normalizada**: `normalizar(texto)`, con la misma función del motor (R-11). El adaptador (E3.8) debe respetar este contrato.
>
> Como E1 prohíbe dos textos iguales tras normalizar, los `id` no se repiten. El motor rechaza con `ERROR_CONTENIDO` los `id` duplicados y los textos que coinciden tras normalizar.
>
> Ningún `id` puede codificar el grupo. Por ejemplo, `g2-3` queda prohibido.

## C-3. CX-15 (§5.3) e IN-2 (§5.7)

CX-15 pasa a decir:

> Cambiar una palabra de grupo, un nivel, un texto o `ordenGrilla` cambia la huella. Los `ids` de un grupo o los grupos en otro orden dan la misma huella. Un campo fuera del esquema 1 (por ejemplo, `categoria`) da `ERROR_CONTENIDO`.

A IN-2 (E3.8) se agrega:

> Cambiar el nombre visible de una categoría o un señuelo no cambia la huella, porque el adaptador no los pasa al motor.

## C-4. Clasificación de Conexiones (§1.5)

Las verificaciones de un toque se hacen en este orden:

1. `ACCION_INVALIDA`: la acción no es exactamente `{ palabraId: <cadena> }`.
2. `PALABRA_INVALIDA`: el `id` no existe.
3. `YA_RESUELTA`.
4. Si la palabra estaba marcada, se desmarca. Si no, se marca.
5. Con la 4.ª marcada, primero `GRUPO_REPETIDO` y después la evaluación.

| Tipo | Código |
|---|---|
| Rechazada | `ACCION_INVALIDA`, `PALABRA_INVALIDA`, `YA_RESUELTA`, `GRUPO_REPETIDO` |
| Aceptada sin puntos | `SELECCIONADA` y `DESMARCADA`. También `GRUPO_INCORRECTO`, del 1.º al 4.º error |
| Aceptada con puntos | `GRUPO_RESUELTO`, cuando quedan otros grupos |
| Finalizadora | `GRUPO_RESUELTO` del último grupo, con motivo `completa` y puntuable. `GRUPO_INCORRECTO` del 5.º error, con motivo `sin-vidas` y no puntuable |

## C-5. Visibilidad (§2.2)

La vista **pública** nunca contiene, en ningún momento (en curso, terminada por cualquier motivo o con el cierre pendiente):
- los grupos pendientes;
- el `nivel` de un grupo pendiente;
- la pertenencia de una palabra sin resolver;
- cualquier indicio de cuántas palabras marcadas comparten grupo (la pista "te falta una" sigue afuera).

La vista **completa** incluye los grupos pendientes.

La práctica tiene la misma política que la diaria: no revela los grupos pendientes ni sus categorías.

## C-6. Generación de `ordenGrilla` (P-6)

El motor usa `ordenGrilla` tal como viene en la definición. La regla de generación (derivada del contenido y de una semilla del día, sin agrupar las palabras por grupo) se define en E3.8, con el adaptador.

## C-7. Señuelos y grupos alternativos (§2.2)

> **El motor** garantiza que **solo los cuatro grupos declarados** se pueden resolver. Cualquier otra combinación de cuatro palabras cuenta como `GRUPO_INCORRECTO` y consume una vida. El motor no entiende el significado de las palabras, así que **no puede garantizar** que no exista otra agrupación razonable.
>
> **La unicidad semántica** es del proceso editorial y del checklist de revisión humana. Lo que se decidió (decisión 4 de E1, confirmada el 2026-12-22):
> - Un señuelo solo se incorpora si no permite formar un segundo grupo completo de cuatro con una justificación razonable.
> - La dificultad surge de la deducción, no de la confusión arbitraria.
> - El editor garantiza que la solución sea inequívoca.
>
> **El validador de E1** marca como error un señuelo que no es una palabra del tablero y un señuelo sin justificación. La ausencia de señuelos sigue siendo un aviso.
>
> Los señuelos no forman parte de la definición del motor ni de la huella.
>
> **CX-24** verifica el comportamiento técnico del motor ante una combinación alternativa. **No** demuestra que haya unicidad semántica.

## C-8. Contenido válido y pruebas nuevas (§5.3)

**Contenido válido (CX-11).** Si no se cumple alguna de estas condiciones, el resultado es `ERROR_CONTENIDO`:
- Hay exactamente 16 palabras y 4 grupos de 4.
- Los niveles son exactamente 1, 2, 3 y 4.
- Cada `texto` es una cadena no vacía y sin espacios en los bordes.
- No hay dos textos iguales tras `normalizar`.
- Los `id` son cadenas no vacías y sin repetir.
- Cada `id` está en exactamente un grupo.
- `ordenGrilla` contiene exactamente los 16 `id`.

**Pruebas nuevas:**

| Id | Caso |
|---|---|
| CX-16 | Propiedades con semilla (500 partidas): replay igual a `aplicar`, rechazos sin cambios, V-1, V-2 y V-5, errores que no bajan, selección de 0 a 3, resueltos que siempre son grupos declarados y vista pública sin filtraciones |
| CX-17 | Acción mal formada: `ACCION_INVALIDA`, sin cambios |
| CX-18 | Secuencias inválidas: antes de iniciar, después de terminar y con un reloj que retrocede |
| CX-19 | Práctica: misma mecánica y misma visibilidad que la diaria, con otra huella |
| CX-20 | La vista pública no filtra nada de lo que lista C-5. La vista completa sí trae los grupos pendientes |
| CX-21 | Los textos se muestran como vienen. Un texto en NFD da la misma huella que en NFC |
| CX-22 | Con 3 marcadas, la vista no revela si comparten grupo |
| CX-23 | Un conjunto fallado que contiene una palabra ya resuelta da `YA_RESUELTA` |
| CX-24 | Combinación alternativa "razonable" (señuelo): `GRUPO_INCORRECTO`. Es un comportamiento técnico, no una demostración de unicidad semántica |
