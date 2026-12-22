# Informe técnico E3.1: núcleo genérico del motor

**Fecha:** 2026-12-22 · **Especificación:** `docs/e2-diseno-motor.md` (E2 v0.6) con `docs/e2-enmiendas-e3.1.md` · **Estado:** entregado para revisión, con las correcciones aprobadas en la revisión de desviaciones. No incluye E3.2 ni ninguna etapa posterior.

**Historia:** entrega inicial en `1d1efb1`; correcciones D-3, D-5, D-7 y D-8 y enmiendas de E2 en el commit siguiente (ver §4).

## 1. Qué se implementó

- **`texto`**: `normalizar`, trasladada del validador sin cambios de comportamiento (R-11).
- **`lexico`**: solo la interfaz `Lexico` (`id`, `existe`, `formas`), sin datos.
- **`contenido/huella`** (§1.8):
  - Comparación de cadenas por puntos de código sobre NFC.
  - FNV-1a de 64 bits con `BigInt`.
  - Forma canónica y serialización con la gramática de §1.8.
  - Esquema 1 de las cuatro disciplinas: describe la forma de los datos, no las reglas de juego.
  - `calcularHuella`, `textoCanonico` y `huellaLexico`.
- **`nucleo`** (§1.4, §1.5, §4):
  - `crearNucleo(disciplinas, puntuaciones = [])`, que devuelve `crearPartida`, `iniciar`, `sincronizar`, `aplicar`, `vista` y `reconstruir`.
  - `vista.puntosAsegurados` (`number | null`), con la interfaz de puntuación separada de las reglas y sin fórmulas reales (enmienda A-5).
  - Cuatro tipos de resultado, cabecera inmutable y eventos.
  - Vencimiento materializado solo por `sincronizar`, y `vista` como proyección pura.
  - `reconstruir`, con las verificaciones genéricas de §1.4 en orden.

No se implementó ninguna de las cuatro disciplinas, ni el adaptador editorial, la fachada `index.ts`, la puntuación o la jornada.

## 2. Archivos

| Archivo | Cambio | Líneas |
|---|---|---|
| `packages/engine/src/texto/normalizar.ts`, `index.ts` | Nuevo | 10 |
| `packages/engine/src/lexico/index.ts` | Nuevo | 11 |
| `packages/engine/src/contenido/huella/` (`comparar`, `fnv1a`, `canonico`, `esquema1`, `huella`, `index`) | Nuevo | 325 |
| `packages/engine/src/nucleo/` (`codigos`, `tipos`, `igualdad`, `nucleo`, `index`) | Nuevo | 542 |
| `packages/engine/test/ayuda.ts` | Nuevo: disciplina de prueba (solo en pruebas), generador con semilla | 94 |
| `packages/engine/test/nucleo.test.ts` | Nuevo: NU-1 a NU-10, NU-13, NU-14, NU-17, NU-19 a NU-24 | 444 |
| `packages/engine/test/huella.test.ts` | Nuevo: NU-15, NU-16, NU-18 y huella del léxico | 144 |
| `packages/engine/test/dependencias.test.ts` | Nuevo: NU-11 | 61 |
| `tools/content/validator.ts` | **Modificado (E1):** se borra la definición local de `normalizar`, que pasa a importarse del motor y se reexporta con el mismo nombre (R-11). Ninguna otra línea cambia | −5 / +3 |
| `package.json` | **Modificado (E0):** el script `test` agrega `"packages/engine/test/*.test.ts"`. Es necesario para que GitHub Actions corra las pruebas del motor | 1 |
| `docs/revision/informe-e3.1.md` | Nuevo: este informe | — |
| `docs/e2-enmiendas-e3.1.md` | Nuevo (correcciones): enmiendas A-1 a A-10. E2 v0.6 no se modifica | — |

Sin dependencias nuevas: no hay `node_modules` ni `package-lock.json`.

## 3. Decisiones de implementación

1. **`crearNucleo(disciplinas)`.** El núcleo no puede importar disciplinas (§1.2), así que las recibe y devuelve las operaciones del contrato. Cada disciplina cumple la interfaz `ReglasDisciplina`, que declara:
   - Versiones de reglas, con sus versiones de puntuación compatibles y sus parámetros oficiales por contexto.
   - El descriptor de huella por esquema.
   - `verificarContenido`, `estadoInicial`, `evaluar` y `proyectar`.
2. **Copias JSON.** Todo lo que guarda la partida es JSON puro y no comparte referencias con lo que devuelve una disciplina (NU-9).
3. **Rechazos.** Un rechazo devuelve el mismo objeto partida que recibió, así que la identidad se cumple por construcción (NU-13).
4. **`vista` proyecta sobre `sincronizar(p, t).partida`** sin quedársela. Con eso V-2 se cumple por construcción. `vista.secuencia` es la que debe llevar la próxima acción.
5. **Errores de programación.** Un `ahora` que no es un entero, un `id` vacío o una fórmula que devuelve puntos fuera de 0..1000 lanzan una excepción: son errores de quien llama, no del juego. Cualquier entrada que pueda llegar del jugador (la acción) se rechaza con un código y nunca lanza.
6. **Verificación de tipos.** Corrí `tsc` 5.7 con `strict` sobre `packages/engine/src` mediante `npx`, sin errores y sin agregarlo al repo.

## 4. Desviaciones respecto de E2 v0.6 y su resolución

Las desviaciones se informaron antes de implementar y se revisaron una por una (`revision-desviaciones-e3.1.md`). Las resoluciones aprobadas quedaron como enmiendas en `docs/e2-enmiendas-e3.1.md`; E2 v0.6 no se modificó.

| # | Desviación | Resolución aprobada | Enmienda |
|---|---|---|---|
| D-1 | `aplicar`, `vista` y `sincronizar` no reciben la definición | Se mantiene. La partida en memoria incluye el estado derivado, que no es fuente de verdad. Se persisten cabecera y eventos (más la caché opcional) y se reconstruye con la definición obtenida por `contenidoId` | A-1 |
| D-2 | `CACHE_DISTINTA` sin vía de entrada | Se mantiene el 4.º parámetro opcional de `reconstruir` | A-2 |
| D-3 | Faltaba `id`, y `ahora` no tenía efecto | **Corregido:** `crearPartida(definicion, contexto, parametros, id)` | A-3 |
| D-4 | Reloj que retrocede | Se mantiene `TIEMPO_INVALIDO` | A-4 |
| D-5 | La vista no tenía puntos asegurados | **Corregido:** `vista.puntosAsegurados: number \| null` y `crearNucleo(disciplinas, puntuaciones = [])`, sin fórmulas reales. Prueba NU-24 | A-5, A-8 |
| D-6 | Evento mal formado sin fila en §1.4 | Se mantiene `EVENTO_NO_VALIDO` antes de `SECUENCIA_ROTA` | A-6 |
| D-7 | NU-22 (a) no se podía cumplir con el orden de §1.4 | **Corregido:** se aclaró E2 y se quitó del código la rama inalcanzable | A-7 |
| D-8 | Grupos sin `ids[0]` | **Reclasificado** como detalle de implementación, sin regla nueva. Se corrigió el mensaje: ahora dice si un `id` está en más de un grupo o si un grupo no tiene `ids` | Nota final de las enmiendas |
| D-9 | `huellaLexico` en el motor | Se mantiene como implementación de referencia. Cuando se implemente R-12, `tools/dictionary` la importará desde TypeScript. R-12 no se implementa ahora | A-9 |
| D-10 | README del motor desactualizado | No se toca, por decisión de Mariano | — |

**Hallazgos:**
- **Bug de la ñ en NFD.** Se corrige en un commit propio, separado de estas correcciones y previo a E3.2, en `normalizar` (TypeScript) y en `norm()` (`tools/dictionary/build.py`).
- **Errata de E2 §4.2.** Registrada en la enmienda A-10.

## 5. Pruebas

### 5.1. Núcleo

| Prueba | Archivo | Resultado local |
|---|---|---|
| NU-1 a NU-10, NU-13, NU-14, NU-17, NU-19 a NU-24 | `nucleo.test.ts` | Aprobadas |
| NU-11 | `dependencias.test.ts` | Aprobada. La verifiqué también con un archivo trampa temporal: detectó `node:fs`, la dependencia prohibida y `Date.now` |
| NU-15, NU-16, NU-18 | `huella.test.ts` | Aprobadas. Los vectores coinciden con los de §1.8: 271 bytes, `293a79650a703ab0`; con `practica`, `f22bb57b2cb83da9` |
| NU-12 | — | No corresponde a E3.1 (va en E3.6b) |
| Extras: errores de `crearPartida` y huella del léxico | `nucleo.test.ts`, `huella.test.ts` | Aprobadas |

En total son 25 pruebas nuevas: 24 en la entrega inicial y NU-24 en las correcciones. NU-20 corre 1.000 secuencias con una semilla fija, así que el resultado es reproducible.

### 5.2. E1: antes y después

Lo comparé prueba por prueba, por nombre, en Linux (Node 22.23.5).

| Entorno | Antes de E3.1 (`466ced7`) | Después de E3.1 | Pruebas que cambiaron de estado |
|---|---|---|---|
| Con `data/dicc.tsv` | 51 aprobadas | 51 aprobadas | Ninguna |
| Sin `data/dicc.tsv` | 49 aprobadas, 2 omitidas, 0 fallidas | 49 aprobadas, 2 omitidas, 0 fallidas | Ninguna |

**`npm test` completo después de las correcciones de E3.1:**
- Con el diccionario: 76 aprobadas.
- Sin el diccionario: 74 aprobadas, 2 omitidas y 0 fallidas.

Las 2 omitidas son las mismas de siempre: las de integración por línea de comandos.

### 5.3. Verificación pendiente

- **GitHub Actions, Linux y Windows:** el resultado va en el mensaje de entrega, porque este informe se escribe antes del push. Ahí no está `data/dicc.tsv`, así que lo esperado es 74 aprobadas, 2 omitidas y 0 fallidas.
- **Windows local:** lo corrés vos con `npm test`. Lo esperado es 74 / 2 / 0 sin el diccionario, o 76 aprobadas con él.

## 6. Limitaciones

- La disciplina de prueba verifica el mecanismo genérico. Las verificaciones específicas (`EVENTO_NO_VALIDO` y `MOTIVO_FIN_INCORRECTO` con reglas reales) se prueban en E3.2 a E3.5.
- La huella no es antifraude y puede tener colisiones (§1.8).
- En el prototipo, la partida y su contenido están en el navegador (R-4, §1.7).
- Las pruebas no tienen verificación de tipos, porque haría falta `@types/node` como dependencia. Solo se verifica el código de `src`.
