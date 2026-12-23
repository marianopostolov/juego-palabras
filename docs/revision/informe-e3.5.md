# Informe técnico de E3.5: Contrarreloj

**Fecha:** 2026-12-23 · **Base:** `8393fdd` · **Autorización:** Mariano, 2026-12-23, sobre la propuesta revisión 5 (DCR-1 a DCR-9, K-1 A, K-2 A y la regla del anagrama desordenado) · **Estado:** entregada, pendiente de revisión y aprobación. No se avanzó a E3.6.

## 1. Commits

| Commit | Contenido |
|---|---|
| `44973e3` | Documentación: `docs/revision/propuesta-e3.5.md` (revisión 5, md5 `6856145f…`, sin cambios respecto de la aprobada) y `docs/e2-enmiendas-e3.5.md` (T-1 a T-9) |
| `504cdbc` | Implementación: disciplina, ayudas de prueba, CR-1 a CR-27 y NU-11 |
| (este informe) | `docs/revision/informe-e3.5.md`, en un commit propio (ver §7, D-1) |

## 2. Archivos

**Creados:**
- `docs/e2-enmiendas-e3.5.md`
- `docs/revision/propuesta-e3.5.md`
- `docs/revision/informe-e3.5.md`
- `packages/engine/src/disciplinas/contrarreloj/codigos.ts`: nombre, tipos, `MINIMO_OPCIONES = 2`, rechazos, hechos y motivo `sin-ejercicios`.
- `packages/engine/src/disciplinas/contrarreloj/validacion.ts`: `accionDe`, `formaAnagrama`, `mismasLetras`, `esOpcion`, `igualesNfc` y `verificarContenido`.
- `packages/engine/src/disciplinas/contrarreloj/reglas.ts`: `crearContrarreloj` y `EstadoContrarreloj`.
- `packages/engine/src/disciplinas/contrarreloj/vista.ts`: `proyectar`, `EjercicioVisible`, `TableroPublico` y `TableroCompleto`.
- `packages/engine/src/disciplinas/contrarreloj/index.ts`
- `packages/engine/test/ayuda-cr.ts`: 7 ejercicios inventados de los 4 tipos, con `araña`, `RAMO → amor` y `PAPA`/`PAPÁ`.
- `packages/engine/test/contrarreloj.test.ts`: CR-1 a CR-27.

**Modificados:**
- `packages/engine/test/dependencias.test.ts`: +2 líneas, `"disciplinas/contrarreloj": ["nucleo", "texto", "contenido/huella"]`.

**Sin cambios** (verificado con `git diff --stat 8393fdd`): el núcleo, `contenido/huella` (incluido `ESQUEMA_1`), `texto`, `lexico`, las otras tres disciplinas, E1 (`content/`, `tools/`), `package.json` y `.github/`. No se agregaron dependencias.

## 3. Pruebas

Comando: `node --experimental-strip-types --no-warnings --test --test-reporter=tap tools/content/validator.test.ts tools/dictionary/build.test.ts packages/engine/test/*.test.ts`.

| Entorno | Pruebas | Aprobadas | Omitidas | Fallidas |
|---|---|---|---|---|
| Local, con `data/dicc.tsv` (SHA-256 `7fa8ba3e0d37db80…`) | 180 | 180 | 0 | 0 |
| Local, sin diccionario | 180 | 178 | 2 | 0 |
| CI `ubuntu-latest`, run 51242155445 | 180 | 178 | 2 | 0 |
| CI `windows-latest`, run 51242155445 | 180 | 178 | 2 | 0 |

Las 2 omitidas son las de siempre, que necesitan el diccionario: «integración: la muestra del 2027-01-04 pasa sin errores por la línea de comandos» y «integración: el ejemplo con errores falla por la línea de comandos».

**Comparación por nombre de las 153 pruebas anteriores.** Antes de implementar guardé la salida TAP sobre `8393fdd` con y sin diccionario, y la comparé con la de `504cdbc`, prueba por prueba:
- **Con diccionario:** antes 153 aprobadas; después, las mismas 153 siguen aprobadas.
- **Sin diccionario:** antes 151 aprobadas y 2 omitidas; después, las mismas 151 aprobadas y las mismas 2 omitidas.
- No cambió el estado de ninguna, no falta ninguna y no hay nombres repetidos. Las 27 nuevas son CR-1 a CR-27. NU-11 conserva su nombre y aprueba con la regla nueva.

**TypeScript estricto** (`tsc 5.7 --noEmit --strict`, sobre `packages/engine/src`, como en las etapas anteriores): 0 errores.

**Reporte del validador** (`tools/content/validate.ts data/dicc.tsv content/dias`): antes y después da código de salida 0 y md5 `fa50fbe47aee97b5daed984f6191852a`. Es idéntico byte a byte (`cmp`).

## 4. Cumplimiento de CR-1 a CR-27

Todas aprueban. Qué comprueba cada una:

| Id | Cumplimiento |
|---|---|
| CR-1 | En la intrusa: `MESA` da `ACIERTO`, suma y avanza. `GATO` (opción existente) da `FALLO`, avanza y agrega un evento. `NINGUNA` da `OPCION_INVALIDA`, con la partida idéntica, sin evento y con el mismo índice y contadores |
| CR-2 | Segunda respuesta al índice 1: `FUERA_DE_TURNO`. Secuencia repetida: `SECUENCIA_INVALIDA`. Los dos sin cambios |
| CR-3 | `NARANJA`, ` naranja `, `Naránja`, `ARAÑA`, `aran\u0303a` (NFD) y otras dan `ACIERTO` |
| CR-4 | De más, de menos, distintas, vacío, solo espacios, espacio interno y signos: `LETRAS_INCORRECTAS` sin cambios |
| CR-5 | El último, acertado o fallado: `FINALIZADORA` `sin-ejercicios`, puntuable solo si acertó. Acción y fin consecutivos con el mismo `en` |
| CR-6 | En `venceEn − 1` se aplica. En `venceEn` da `TIEMPO_AGOTADO` con el cierre en `venceEn` |
| CR-7 | Los 4 tipos en una partida: 4 aciertos y 3 fallos, con los códigos esperados |
| CR-8 | 17 reglas de contenido y 20 casos mal formados, cada uno con su `motivo` (expresión regular) y dentro de `assert.doesNotThrow`. También `verificarContenido` llamado directamente con 9 entradas extrañas. 5 controles válidos (2 opciones, `ÑARAA`, `dificultad` 0, `PAPA`/`PAPÁ`) |
| CR-9 | Rechazos `RECHAZADA`, `FALLO` `ACEPTADA_SIN_PUNTOS`, `ACIERTO` `ACEPTADA_CON_PUNTOS`, último `FINALIZADORA` |
| CR-10 | Replay de partidas por `sin-ejercicios`, por tiempo y en curso. Un `ACIERTO` con una respuesta incorrecta y un índice alterado dan `EVENTO_NO_VALIDO`. Sin el fin da `CIERRE_FALTANTE`, una duración no oficial `CONTEXTO_INCOHERENTE` y una caché alterada `CACHE_DISTINTA` |
| CR-11 | La huella cambia con la respuesta, una opción, el orden de las opciones y de los ejercicios, el enunciado y la dificultad, y no cambia con NFD. `explicacion` da `ERROR_CONTENIDO` |
| CR-12 | `roma` y `mora` frente a `amor`: `FALLO` |
| CR-13 | `arana` frente a `araña`: `LETRAS_INCORRECTAS` |
| CR-14 | Minúsculas, sin tilde o con espacios: `OPCION_INVALIDA`. NFD de una opción: se reconoce. `PAPA` y `PAPÁ` se distinguen |
| CR-15 | Las letras sin cambios dan `FALLO` y avanzan. `{ pasar: true }` da `ACCION_INVALIDA` |
| CR-16 | 12 acciones mal formadas por `aplicar`, sin cambios, más 4 que no son objetos evaluadas en la disciplina (ver D-2) |
| CR-17 | Índices 0, 1, 3, 6, 7 y 99 en el ejercicio 2: `FUERA_DE_TURNO` sin cambios |
| CR-18 | Con un solo ejercicio, la primera respuesta termina, puntuable o no |
| CR-19 | En cada paso: claves exactas, números exactos (sin dificultad), ninguna respuesta fuera de `actual.opciones` y ningún otro enunciado |
| CR-20 | La vista completa trae `respuestas`; la pública no tiene esa clave |
| CR-21 | Mismos parámetros y misma vista en práctica; otra huella. Presentada como diaria da `CONTENIDO_DISTINTO` |
| CR-22 | 500 partidas con semilla `20261223`: 231 por `sin-ejercicios`, 19 por tiempo y 250 en curso. En cada paso comprueba V-1, V-2, V-5, rechazos sin cambios, índice +1, respondidos = aciertos + fallos, el invariante de DCR-8 y la vista sin filtraciones. Al final, el replay es igual |
| CR-23 | Vista vencida con `cierrePendiente`, `sincronizar` en `venceEn` y contadores conservados. `NO_INICIADA`, `PARTIDA_TERMINADA` y `TIEMPO_INVALIDO` sin cambios |
| CR-24 | Todas las opciones y todas las permutaciones de cada anagrama (420 para `naranja`): solo la editorial da `ACIERTO` |
| CR-25 | Recorre todas las hojas de lo expuesto en `sin-ejercicios`, tiempo (al aplicar y sincronizado), vencida sin sincronizar y `PARTIDA_TERMINADA`. En todos `actual` es `null`. Lo interno guarda las respuestas y `reconstruir` funciona |
| CR-26 | Con la caché alterada a `actual = total`, los índices `total` y `total − 1` dan `FUERA_DE_TURNO` sin cambios. `reconstruir` da `CACHE_DISTINTA` |
| CR-27 | Antes de iniciar, `actual` es `null` en las dos vistas y no aparece ningún texto del contenido; `aplicar` da `NO_INICIADA`. En curso empieza en 0 y sube de a uno, los rechazos no cambian la vista y la última respuesta deja `null`. Por tiempo, `null`. Vencida sin sincronizar, `null` sin modificar la partida. `proyectar` con índice 0 decide por el ciclo |

## 5. Contratos de la revisión 5

- **Visibilidad (DCR-1, DCR-6 y DCR-9).** `proyectar` arma `actual` solo si el ciclo recibido es `en-curso`. La vista pública no tiene `respuestas`, `dificultad` ni respuestas anteriores (CR-19, CR-25 y CR-27).
- **Rechazos sin cambios.** `evaluar` devuelve `{ rechazo }` sin tocar el estado, y el núcleo devuelve la partida original (CR-1, CR-2, CR-4, CR-16, CR-17 y CR-22).
- **Cierre del último ejercicio.** `finaliza` vale `sin-ejercicios` cuando `actual + 1 === ejercicios.length`, en la misma acción (CR-5, CR-18 y CR-27).
- **Normalización.** Una sola `normalizar` de `texto` para mismas letras, desordenado y respuesta del jugador (con `trim`). La ñ es distinta de la n (CR-3, CR-8 y CR-13).
- **Contenido mal formado.** `verificarContenido` revisa el tipo de cada campo que lee antes de usarlo y nunca lanza. La huella rechaza `dificultad` y los campos de más (CR-8).

## 6. Limitaciones conocidas

- **L-1, R-4 del prototipo:** la definición completa, con las respuestas, viaja al navegador.
- **L-2:** la muestra del 04/01 no se puede jugar en el motor hasta que el adaptador de E3.8 traduzca el formato de E1 (K-2, T-2).
- **L-3:** los motivos de `verificarContenido` nombran la ruta como `ejercicios[i]…`. Los de la huella la nombran como `contenido.ejercicios[i]…`. Los dos identifican el campo, pero el prefijo no es igual. Lo dejé así para no tocar la huella.
- **L-4, riesgos R-1 y R-3 de la propuesta:** un jugador rápido puede agotar 20 ejercicios antes del minuto (DCR-2, queda para E4). Adivinar en las preguntas con opciones no cuesta nada (P-19).

## 7. Desviaciones

- **D-1. Tres commits en lugar de dos.** El informe va en un commit propio, después de la implementación, porque incluye los resultados de CI de `504cdbc`. No cambia código.
- **D-2. CR-16, «la acción no es un objeto».** Por `aplicar` no llega a la disciplina: el núcleo exige un objeto con `secuencia` y antes responde `SECUENCIA_INVALIDA` (`nucleo.ts`, `aplicar`). La prueba lo cubre de dos formas: por `aplicar`, con todas las demás formas mal formadas (falta un campo, tipos equivocados, negativo, campo extra), y con `evaluar` llamada directamente sobre `null`, número, cadena y lista, que da `ACCION_INVALIDA`. El núcleo no se modificó.
- **D-3. CR-22, mezcla del generador.** Con un 4 % de saltos largos de tiempo, la semilla daba 9 partidas por tiempo, menos de las 10 exigidas. Lo subí al 6 % y da 19. Es un ajuste del generador de la prueba, no del motor.
- **D-4. `tsc` sobre las pruebas.** Como en las etapas anteriores, el modo estricto se corre sobre `packages/engine/src`. Las pruebas no tienen `@types/node` y no se puede agregar sin una dependencia nueva. Las pruebas corren con `--experimental-strip-types`, que no verifica tipos.

**Falta:** tu `npm.cmd test` en Windows después de `git pull`. Lo esperado es 180 pruebas: 178 aprobadas y 2 omitidas sin `data/dicc.tsv`, o 180 aprobadas si tenés el diccionario.
