# E3.2 Palabra oculta: propuesta técnica previa a la implementación

**Fecha:** 2026-12-22 · **Base:** `main` en `b6e00fc` · **Documentos:** `docs/e2-diseno-motor.md` (E2 v0.6) y `docs/e2-enmiendas-e3.1.md` · **Estado:** propuesta. No hay código ni commits. La implementación necesita tu autorización explícita.

Marcas de confianza: (seguro) quiere decir verificado en el repo o en E2; (probable) es mi lectura; (adivinando) es una estimación.

---

## 1. Resumen ejecutivo

1. **E3.2 entra en el núcleo de E3.1 casi sin tocarlo** (seguro).
   - La disciplina cumple el contrato `ReglasDisciplina` que ya existe.
   - El ciclo de vida, el tiempo, la secuencia, los cuatro tipos de resultado, el replay genérico y `sincronizar` no cambian.
   - Lo nuevo es la carpeta `disciplinas/palabra-oculta/` y sus pruebas, PO-1 a PO-15 más 6 casos adicionales.
2. **Hay un hueco real: el léxico.**
   - `evaluar(estado, accion, ctx)` no recibe el léxico, y la interfaz `Lexico` no tiene `huella` (seguro).
   - La huella de la definición incluye `lexico.{id, huella}`, pero nada comprueba que el léxico que se usa para validar sea ese.
   - Si se reconstruye una partida con otro léxico, puede pasar la verificación de huella y dar otro resultado.
   - Esto es la decisión **DP-1**. Recomiendo una verificación explícita, que toca el núcleo en un punto y necesita una enmienda de E2.
3. **Tres contradicciones menores entre E2 y E1** que conviene enmendar antes de programar (§7.2):
   - el nombre `objetivo`;
   - la "pista" de PO-15;
   - el límite superior del largo del objetivo.
4. **Decisiones pendientes:** 9 en total (§7.1). Las que afectan el diseño son DP-1 a DP-4. Las otras cinco son de nombres o de visibilidad y tienen una recomendación por defecto.
5. **Qué no incluye:** puntuación (P-10 sigue en el simulador), jornada, ranking, backend, interfaz, el léxico real para el navegador (R-12) y las otras tres disciplinas.

---

## 2. Alcance funcional

### 2.1. Lo que ya está determinado por E2 (no requiere decisión)

| Tema | Regla | Fuente |
|---|---|---|
| Acción | Única: `intentar(palabra)`. El armado letra por letra es de la interfaz | §2.1 |
| Validación | Rechazos en este orden: `CARACTERES_INVALIDOS`, `LARGO_INCORRECTO`, `NO_EXISTE`, `REPETIDA`. Ninguno consume intento ni cambia nada (tipo 1, R-13) | §2.1, §1.5, P-1, P-2 |
| Caracteres admitidos | a-z, ñ, vocales con tilde y ü. Se aceptan mayúsculas, espacios en los bordes y tildes combinadas (NFD) | §2.1, PO-10 |
| Largo | Se compara con el objetivo **después de normalizar** | §2.1 |
| Normalización | `normalizar` del motor (R-11): minúsculas, sin tildes ni diéresis, ñ distinta. Con NFC al principio (commit `65c0508`) | §2.1, A |
| Existencia | Se consulta el léxico con la forma normalizada. Incluye las formas con pronombres pegados (D11), si el léxico las tiene | §2.1, D11 |
| Repetida | Se compara la forma normalizada: `cortes` y `cortés` son un solo intento | PO-9 |
| Evaluación | Correcta, presente o ausente, con dos pasadas: primero las correctas y después las presentes, hasta agotar la cantidad de cada letra del objetivo | §2.1 |
| Salida | El motor devuelve códigos, no colores | §2.1, R-5 |
| Teclado | Estado acumulado. No retrocede: correcta > presente > ausente | §2.1, PO-11 |
| Fin por resolver | El intento coincide con el objetivo (comparación normalizada: `camion` resuelve `camión`). Es finalizadora, con motivo `resuelta` y puntuable | §2.1, §1.5 |
| Fin por intentos | El 6.º intento válido sin acertar. Es finalizadora, con motivo `sin-intentos`. **No se revela la palabra** | §2.1, §1.5 |
| Fin por tiempo | 90 s. Lo materializa `sincronizar` (núcleo) | §2.1, §4 |
| Intentos fallidos 1 a 5 | Aceptada sin puntos, código `INTENTO_FALLIDO` | §1.5 |
| Parámetros oficiales | `duracionMs` 90.000 e `intentos` 6, iguales en `diaria` y `practica` | §1.4 |
| Huella | `contenido = { objetivo (con tildes), lexico: { id, huella } }`. El descriptor ya existe en `esquema1.ts` | §1.8 |
| Comodines | Afuera (solo en modo libre) | §2.1 |
| Fuera de lista | **No aplica a Palabra oculta.** Esa regla es del Constructor (D10). Acá una palabra válida que no es el objetivo es un intento fallido | §1.5, D10 |

### 2.2. Representación (diseño, no código)

**Acción**, tal como llega a `aplicar`:

```
{ secuencia: n, palabra: "<texto tal como lo escribió el jugador>" }
```

`secuencia` la consume el núcleo. En el evento se guarda `{ palabra }` sin tocar: se registra la entrada cruda, no la normalizada, porque así es auditable y el replay vuelve a normalizar.

**Evento de acción**, generado por el núcleo de E3.1 sin cambios:

```
{ secuencia, tipo: "accion", en, datos: { accion: { palabra }, resultado: { tipo, codigo, puntuable } } }
```

**Estado de la disciplina** (`estado.disciplina`). Es JSON puro, derivado y nunca fuente de verdad (A-1):

| Campo | Contenido |
|---|---|
| `objetivo` | Forma con tildes, como viene en la definición (por ejemplo, `camión`) |
| `normalizado` | `normalizar(objetivo)`, por ejemplo `camion` |
| `intentosMaximos` | `parametros.intentos` (6) |
| `intentos` | Lista de `{ forma, letras: [{ letra, estado }] }`, donde `forma` es la normalizada |
| `teclado` | Objeto `letra → estado`, solo con las letras usadas |
| `resuelta` | Booleano |

**Estados de letra:** `correcta`, `presente` y `ausente` (DP-8).

**Vista (`tablero`)**, según la visibilidad:

| Campo | Pública | Completa |
|---|---|---|
| `largo`, `intentosMaximos`, `intentosRestantes`, `intentos`, `teclado` | Sí | Sí |
| `objetivo` | **Solo si `resuelta`**. En los demás casos, `null`, incluidos `sin-intentos` y tiempo (DP-5) | Siempre |

### 2.3. Algoritmo de validación y evaluación

1. **Acción mal formada:** no es un objeto, `palabra` no es una cadena o hay campos de más. Se rechaza con `ACCION_INVALIDA` (DP-3).
2. **Forma de entrada:** `e = palabra.trim().normalize("NFC").toLowerCase().normalize("NFC")`.
3. **Caracteres:** si `e` no cumple `^[a-zñáéíóúü]+$`, el resultado es `CARACTERES_INVALIDOS`.
   - Así se rechazan los dígitos, los espacios intermedios, los emoji, `à`, `ç` y los caracteres de ancho cero.
   - Una `İ` mayúscula turca también: en minúscula queda con un punto combinante, que no está en la lista.
4. **Largo:** si `normalizar(e)` y el objetivo normalizado tienen distinta cantidad de letras, contadas por puntos de código, el resultado es `LARGO_INCORRECTO`.
5. **Existencia:** si `!lexico.existe(normalizar(e))`, el resultado es `NO_EXISTE`.
6. **Repetida:** si la forma normalizada ya está entre los intentos, el resultado es `REPETIDA`.
7. **Evaluación en dos pasadas** sobre las letras normalizadas.
8. **Clasificación:**

   | Caso | Tipo | Código | Motivo |
   |---|---|---|---|
   | La forma coincide con el objetivo | `FINALIZADORA` | `INTENTO_CORRECTO` (DP-8) | `resuelta`, puntuable |
   | Es el 6.º intento | `FINALIZADORA` | `INTENTO_FALLIDO` | `sin-intentos`, puntuable `false` (DP-4) |
   | Cualquier otro | `ACEPTADA_SIN_PUNTOS` | `INTENTO_FALLIDO` | — |

La disciplina no lee el reloj ni el contexto. Por eso es determinista (R-1) y el replay produce los mismos códigos.

### 2.4. Contenido válido al crear la partida (`verificarContenido`)

**Determinado por E2:** un objetivo vacío o de 3 letras da `ERROR_CONTENIDO` (PO-12). La huella exige `lexico.huella` con 16 caracteres hexadecimales.

**Propuesto, pendiente de DP-2:**
- El objetivo está en NFC, en minúsculas y solo con los caracteres de §2.3.
- Normalizado, tiene **entre 4 y 7 letras**, el rango editorial de E1 y el del léxico de R-12.
- Su forma normalizada **existe en el léxico inyectado**. Si no existiera, la partida no se podría ganar, porque el intento correcto daría `NO_EXISTE`.

**Propuesto, pendiente de DP-1:** `contenido.lexico.id` y `contenido.lexico.huella` coinciden con el léxico inyectado.

---

## 3. Integración con E3.1

| Pieza de E3.1 | Cómo la usa E3.2 | ¿Cambia? |
|---|---|---|
| `crearNucleo(disciplinas, puntuaciones)` | `crearNucleo([crearPalabraOculta(lexico)])`, sin puntuaciones, así que `puntosAsegurados` es `null` (A-5) | No |
| `crearPartida` | Llama a `verificarContenido` y `estadoInicial`. Calcula la huella con el descriptor existente | No |
| `iniciar`, `sincronizar`, vencimiento, `TIEMPO_AGOTADO`, `TIEMPO_INVALIDO`, `SECUENCIA_INVALIDA` | Genéricos | No |
| `aplicar` | Llama a `evaluar(estado, { palabra }, ctx)`. El núcleo arma los eventos y el tipo de resultado | No |
| `vista` | Llama a `proyectar(estado, visibilidad, ciclo)` | No |
| `reconstruir` | Hace el replay con `evaluar` y compara el código, el tipo y si es puntuable (`EVENTO_NO_VALIDO`). `CIERRE_FALTANTE` y `MOTIVO_FIN_INCORRECTO` salen de `finaliza` | **Solo con DP-1 opción A:** además verifica el léxico (§3.1) |
| `Lexico` (interfaz) | Se usa `existe`. `formas` no hace falta en E3.2 | **Con DP-1:** se agrega `readonly huella: string` |
| Separación entre motor, contenido y puntuación | La disciplina no importa `puntuacion`, `metricas` ni `contenido/adaptador`. Solo registra hechos. El contenido llega ya armado como `Definicion` | — |

### 3.1. El léxico: inyección y verificación (DP-1)

**Inyección, sin decisión:** `crearPalabraOculta(lexico)` devuelve un `ReglasDisciplina` con el léxico en su clausura. El núcleo no cambia.

Consecuencia: para reconstruir una partida vieja hay que usar el mismo léxico con el que se jugó. Si R-12 publica léxicos nuevos, se conservan los anteriores por `id` (riesgo 3).

**Verificación, la decisión:**

| Opción | Qué hace | Costo |
|---|---|---|
| **A (recomendada)** | Se agrega `huella` a `Lexico`. `crearPartida` rechaza con `ERROR_CONTENIDO` si no coincide. `reconstruir` llama a una verificación de entorno de la disciplina después de la huella y antes de `SECUENCIA_ROTA`, y si falla da `CONTENIDO_DISTINTO` | Cambia `lexico/index.ts`, `nucleo/tipos.ts` (un método opcional en `ReglasDisciplina`) y `nucleo/nucleo.ts` (unas 5 líneas). Necesita una enmienda de §1.2 y del orden de §1.4 |
| B | Solo se verifica al crear. `reconstruir` no cambia | Con otro léxico, la reconstrucción falla con `EVENTO_NO_VALIDO` si algún intento cambia de veredicto, y pasa en silencio si ninguno cambia. El detalle confunde |
| C | No se verifica nada | La huella del léxico queda decorativa |

La huella del léxico la **declara** quien lo construye: `huellaLexico` sobre sus formas, en las pruebas, y en `tools/dictionary` cuando exista R-12. El motor no la recalcula sobre 75.561 formas en cada partida. Límite: un léxico que declara una huella falsa pasa la verificación. No es antifraude, igual que R-14.

### 3.2. Replay determinista

- El evento guarda la entrada cruda. El replay la normaliza y la evalúa otra vez con el mismo léxico, así que el resultado depende solo de definición, léxico, cabecera y eventos (seguro, por R-1).
- **Consecuencia:** cualquier cambio futuro en `normalizar`, en el alfabeto admitido o en la evaluación cambia veredictos de partidas guardadas. Obliga a subir `versionReglas` y a conservar la versión anterior. El arreglo de NFC fue un caso así, sin partidas reales todavía.

---

## 4. Archivos previstos

### 4.1. Nuevos

| Archivo | Responsabilidad |
|---|---|
| `packages/engine/src/disciplinas/palabra-oculta/index.ts` | Exporta `crearPalabraOculta(lexico)`, los códigos y los tipos públicos |
| `.../palabra-oculta/codigos.ts` | Rechazos, hechos, motivos y estados de letra (R-5) |
| `.../palabra-oculta/validacion.ts` | Forma de entrada, alfabeto, orden de rechazos y `verificarContenido` |
| `.../palabra-oculta/reglas.ts` | `ReglasDisciplina`: versiones, parámetros oficiales, `estadoInicial`, `evaluar` (dos pasadas, teclado y fin) y, con DP-1, la verificación del léxico |
| `.../palabra-oculta/vista.ts` | `proyectar`: oculta el objetivo según §2.2 |
| `packages/engine/test/palabra-oculta.test.ts` | PO-1 a PO-15 y PO-16 a PO-21 |
| `packages/engine/test/ayuda-po.ts` | Léxico de prueba en memoria, con la huella calculada con `huellaLexico`, y definiciones y partidas de ejemplo. Las palabras son inventadas para las pruebas, no contenido real |
| `docs/revision/informe-e3.2.md` | Informe de la entrega |
| `docs/e2-enmiendas-e3.2.md` | Solo si apruebas enmiendas de §7.2. E2 y las enmiendas de E3.1 no se tocan |

### 4.2. Existentes que se modificarían

| Archivo | Cambio | Justificación |
|---|---|---|
| `packages/engine/test/dependencias.test.ts` | Agregar `"disciplinas/palabra-oculta": ["nucleo", "texto", "lexico"]` a `PERMITIDOS`. La lógica de la prueba no cambia | **Obligatorio:** NU-11 hoy falla con cualquier archivo en un módulo no previsto. Así lo pide E2 §1.2 |
| `packages/engine/src/lexico/index.ts` | `readonly huella: string` | Solo con DP-1 opción A |
| `packages/engine/src/nucleo/tipos.ts` y `nucleo.ts` | Verificación de entorno opcional en `reconstruir` | Solo con DP-1 opción A |

**No se tocan:** E1 (`tools/content/*`, `content/*`), `contenido/huella` (el descriptor de Palabra oculta ya existe), `package.json` (el glob ya incluye las pruebas nuevas), el README y `data/`.

### 4.3. Dependencias

**Permitidas:**
- `disciplinas/palabra-oculta` puede usar `nucleo` (tipos y códigos), `texto` y `lexico`.
- Las pruebas pueden usar `node:test`, `node:assert` y `contenido/huella` (para `huellaLexico`).

**Prohibidas:**
- Que el núcleo importe la disciplina.
- Que la disciplina importe otras disciplinas, `puntuacion`, `metricas`, `jornada`, `contenido/adaptador`, `node:*`, `tools/` o `apps/`.
- Reloj, azar, `localeCompare` o `Intl`.
- Paquetes de npm.

NU-11 lo verifica.

---

## 5. Matriz de pruebas

Usan un léxico de prueba inventado, `ahora` fijo y, para las propiedades, el generador con semilla `azar` que ya está en `ayuda.ts`.

| Id | Qué verifica | Grupo |
|---|---|---|
| PO-1 | Acierto en el 1.er y en el 6.º intento: finalizadora, `resuelta`, puntuable, con acción y fin consecutivos y en el mismo `en` | Normal |
| PO-2 | 6 fallos: finalizadora `sin-intentos`. La vista pública no contiene el objetivo, ni con tildes ni normalizado, en ninguna parte del JSON. La completa sí | Fin por regla |
| PO-3 | Letras repetidas: `perro`/`pesar`, `lleno`/`llama`, una letra doble contra una sola y una sola contra una doble. Se compara con una implementación de referencia escrita en la prueba | Evaluación |
| PO-4 | `camion` resuelve `camión`, y la vista muestra `camión` | Normalización |
| PO-5 | `ano` ≠ `año`, en las dos direcciones | ñ |
| PO-6 | `LARGO_INCORRECTO`. `CARACTERES_INVALIDOS` con dígitos, espacio intermedio, emoji, `à`, `ç`, ancho cero, guion y apóstrofo | Rechazos |
| PO-7 | `NO_EXISTE` y `REPETIDA` no consumen intento: la partida queda idéntica, comparada en profundidad (NU-13 aplicada) | Rechazos |
| PO-8 | Forma con pronombres pegados del largo correcto, en el léxico de prueba: aceptada (D11) | Léxico |
| PO-9 | `cortes` y después `cortés`: `REPETIDA` | Ambiguas |
| PO-10 | Mayúsculas (`CAMIÓN`, `Ñ`), espacios en los bordes, tildes y ñ en NFD (`man\u0303ana`) y diéresis (`pingüino`, `pinguino`, `PINGU\u0308INO`): aceptadas y equivalentes | Normalización |
| PO-11 | El teclado no retrocede: correcta, después presente y después ausente siguen en correcta | Evaluación |
| PO-12 | Objetivo vacío o de 3 letras: `ERROR_CONTENIDO`. Con DP-2, también 8 letras, mayúsculas, caracteres fuera del alfabeto y objetivo fuera del léxico | Contenido |
| PO-13 | Clasificación: cada caso de la fila de Palabra oculta de §1.5 da el tipo indicado | Tipos |
| PO-14 | Replay (detalle abajo de la tabla) | Replay |
| PO-15 | Huella: cambiar el objetivo, su tilde, `lexico.id` o `lexico.huella` cambia la huella. Sobre pista y notas, ver §7.2 E-2 | Huella |
| PO-16 | **Tiempo:** un intento en `venceEn − 1` se acepta. En `venceEn` da `TIEMPO_AGOTADO` y agrega exactamente un cierre. Después de `resuelta`, `sincronizar` no agrega nada | Cierre por tiempo |
| PO-17 | **Propiedades**, 500 partidas con semilla (detalle abajo de la tabla) | Propiedades |
| PO-18 | Acción mal formada (sin `palabra`, número, campos de más, `null`): rechazada sin cambios (DP-3) | Secuencias inválidas |
| PO-19 | Secuencias inválidas sobre Palabra oculta: `secuencia` vieja después de un intento (reintento de red), intento antes de iniciar y después de terminada | Secuencias inválidas |
| PO-20 | **Léxico distinto** (DP-1): al crear, `ERROR_CONTENIDO`. Al reconstruir con otro léxico, `CONTENIDO_DISTINTO` con la opción A, o el comportamiento documentado de B | Léxico |
| PO-21 | `practica` se comporta igual que `diaria` y tiene otra huella | Contexto |

**PO-14, replay.**
- Reconstruir partidas `resuelta`, `sin-intentos` y por tiempo da el mismo estado y la misma vista. Las partidas se serializan a JSON antes.
- Un intento inventado que las reglas rechazarían (`NO_EXISTE` o `REPETIDA`) da `EVENTO_NO_VALIDO`.
- Un código cambiado da `EVENTO_NO_VALIDO`.
- `sin-intentos` después de 5 intentos da `MOTIVO_FIN_INCORRECTO`.
- Si falta el fin después del intento que resuelve, da `CIERRE_FALTANTE`.
- `intentos: 7` en los parámetros da `CONTEXTO_INCOHERENTE`.
- Un estado guardado alterado da `CACHE_DISTINTA`.

**PO-17, propiedades.** Partidas generadas con semilla, mezclando entradas válidas, inválidas, repetidas y fuera de tiempo. En todas se comprueba:
- `reconstruir` de la lista resultante da el mismo estado que `aplicar` paso a paso.
- Los rechazos no modifican la partida.
- V-1, V-2 y V-5 con la disciplina real.
- El teclado es monótono.
- La dos pasadas coincide con la referencia.
- Nunca hay más de 6 intentos.
- La vista pública no contiene el objetivo salvo si está `resuelta`.

**Cantidad estimada:** unas 21 funciones `test()` nuevas (adivinando: puede variar en ±3 según cómo se agrupen). El informe da la cifra exacta.

---

## 6. Criterios de aceptación

1. **PO-1 a PO-21 en verde.** PO-12 y PO-20 en la variante que apruebes.
2. **NU-1 a NU-11 y NU-13 a NU-24**, las pruebas de huella y las de `texto` siguen aprobadas. NU-11 pasa con la regla nueva de la disciplina y sin otras excepciones.
3. **E1 conserva sus 51 resultados**, comparados prueba por prueba contra la línea base: 49 / 2 / 0 sin `data/dicc.tsv`, 51 con él.
4. **Las 3 pruebas de `build.py` no cambian.**
5. **Ninguna prueba existente cambia de estado:** ni de aprobada a omitida o fallida, ni de omitida a fallida.
6. **Cero dependencias nuevas.** `package.json` sin cambios.
7. **`tsc` 5.7 en modo estricto** sobre `packages/engine/src`: sin errores. Se corre con `npx`, no se instala.
8. **Determinismo:** PO-14 y PO-17 pasan. Una misma lista de eventos reconstruye el mismo estado en Linux y en Windows.
9. **La vista pública no filtra el objetivo** (PO-2 y PO-17).
10. **Solo se modifican los archivos de §4.2,** con su justificación en el informe.
11. **CI en GitHub Actions en verde**, en ubuntu-latest y windows-latest.
12. **Commit exclusivo de E3.2** (más uno de enmiendas de E2, si las apruebas), con informe. Me detengo al terminar.

**Comandos:**

```
npm test
node --experimental-strip-types --no-warnings --test packages/engine/test/palabra-oculta.test.ts
```

**Resultado esperado.** Hoy son 81 pruebas. Llamo N a las nuevas, unas 21.

| Entorno | Aprobadas / omitidas / fallidas |
|---|---|
| CI Linux y Windows, sin diccionario y con Python | (79 + N) / 2 / 0 |
| Tu Windows con Python 3 | (79 + N) / 2 / 0 |
| Tu Windows sin Python | (76 + N) / 5 / 0 |
| Local con `data/dicc.tsv` | (81 + N) / 0 / 0 |

---

## 7. Decisiones y enmiendas

### 7.1. Requieren tu aprobación

| # | Pregunta | Opciones | Recomiendo | Por qué |
|---|---|---|---|---|
| **DP-1** | ¿Cómo se garantiza que el léxico con el que se valida es el de la definición? | A, B o C (§3.1) | **A** | Es la única que detecta la reconstrucción con otro léxico con un detalle claro. Cuesta 5 líneas en el núcleo y una enmienda |
| **DP-2** | ¿Qué verifica el motor del objetivo, además de PO-12? | Solo PO-12, o PO-12 más alfabeto, minúsculas, NFC, 4-7 letras y existencia en el léxico | **Todo** | E1 lo garantiza en lo editorial, pero el motor no puede depender de eso: la práctica o un contenido manual no pasan por E1. Un objetivo fuera del léxico no se puede ganar. El límite de 7 no está en E2 para el motor. Viene de E1 y R-12 |
| **DP-3** | Código para una acción mal formada | `ACCION_INVALIDA` (nuevo) o reutilizar `CARACTERES_INVALIDOS` | **`ACCION_INVALIDA`** | Es un error de la interfaz, no del jugador. Sin código propio se confunde con un intento con un emoji. Agrega una fila a §1.5 |
| **DP-4** | El 6.º fallo, ¿se registra como puntuable? | `false` en `versionReglas` 1, o esperar a P-10 | **`false`** | §1.5 lo ata a P-10, que sigue pendiente. Si P-10 aprueba puntuación parcial, hay dos caminos. Uno es `versionReglas` 2. El otro, mejor (probable), es que la fórmula lea la cantidad de intentos, que es una métrica, sin depender del indicador (R-7) |
| DP-5 | Por tiempo agotado, ¿la vista pública revela el objetivo? | No, o sí | **No** | Coherente con "sin revelar al fallar" (§6.1) y con `sin-intentos` |
| DP-6 | En práctica, ¿se revela al final? | Igual que en la diaria, o revelar | **Igual** | R-3 permite que la visibilidad cambie por contexto, pero nadie lo decidió. Se puede abrir después |
| DP-7 | ¿Una palabra bloqueada (`content/listas/bloqueadas.tsv`) se acepta como intento? | Sí, si está en el léxico, o rechazarla | **Sí** | La lista bloquea objetivos editoriales. Rechazarla como intento daría `NO_EXISTE` a una palabra que existe, o exigiría un código nuevo. Si no tiene que estar en el léxico del navegador, eso se decide en R-12 |
| DP-8 | Nombres | `INTENTO_CORRECTO` para el intento que resuelve; `correcta`, `presente` y `ausente` para las letras; en el tablero, la forma normalizada del intento | **Esos** | E2 no nombra el código del acierto. La interfaz traduce los códigos (R-5) |
| DP-9 | ¿Las pruebas de E3.2 usan el diccionario real? | No, solo léxico de prueba, o una prueba más que se omite sin `data/dicc.tsv` | **No** | La segunda opción cambia la cantidad de omitidas en CI y en tu Windows. La integración con datos reales es IN-1 (E3.8) |

### 7.2. Enmiendas de E2 que propongo (no las aplico)

| # | Sección | Problema | Texto propuesto |
|---|---|---|---|
| E-1 | §1.8, tabla de contenido, fila de Palabra oculta | En E1, `payload.objetivo` es la forma **normalizada** y `payload.mostrar`, la que lleva tildes. En la huella, `objetivo` es la forma con tildes. El mismo nombre significa cosas distintas (seguro) | Agregar: "El adaptador (E3.8) toma `objetivo` de `payload.mostrar`. `payload.objetivo` (normalizado) se verifica que sea `normalizar(mostrar)` y no entra". La huella no cambia |
| E-2 | §5.2, PO-15 | "Cambiar la pista o las notas no la cambia". Pero la definición del motor no admite campos extra: el esquema 1 da `ERROR_CONTENIDO` por "campo no previsto" (seguro). Además, el formato de E1 no tiene pista | PO-15 queda en "cambiar el objetivo, su tilde o el léxico cambia la huella; un campo fuera del esquema da `ERROR_CONTENIDO`". La segunda mitad pasa a IN-2 (E3.8): "el adaptador descarta notas y campos editoriales, y cambiarlos no cambia la huella" |
| E-3 | §5.2, PO-12 | Solo dice "vacío o de 3 letras". No hay límite superior ni condición de existencia | Según DP-2 |
| E-4 | §1.2 (Lexico) y §1.4 (orden de `reconstruir`) | El léxico no tiene huella y no hay verificación de entorno | Según DP-1 opción A: `Lexico.huella` y la fila "El léxico inyectado es el de la definición → `CONTENIDO_DISTINTO`", después de la huella y antes de `SECUENCIA_ROTA` |
| E-5 | §1.5, fila de Palabra oculta | Falta un rechazo para la acción mal formada y falta el nombre del código del acierto | Según DP-3 y DP-8 |

---

## 8. Riesgos y dependencias

| # | Riesgo | Mitigación |
|---|---|---|
| 1 | Reconstruir con otro léxico pasa la huella | DP-1 opción A |
| 2 | Un cambio en `normalizar` o en el alfabeto cambia veredictos de partidas guardadas | Regla: cualquier cambio en esas funciones sube `versionReglas`. PO-17 detecta el cambio, porque las partidas guardadas en la prueba dejan de reconstruir |
| 3 | Versiones de léxico: R-12 todavía no existe. Cuando haya léxicos nuevos, las partidas viejas necesitan el anterior | Conservar los léxicos por `id`. Es un tema de R-12 y de E3.8, no de E3.2 |
| 4 | El objetivo está en el navegador (R-4) | Conocido y aceptado. PO-2 solo garantiza la pantalla |
| 5 | El léxico real cubre los enclíticos que exige D11 | Verificado en `data/dicc.tsv`: `damelo`, `diselo` y `comerlo` están (seguro). E3.2 no depende de eso, porque usa léxico de prueba |
| 6 | Que la disciplina quede acoplada a la puntuación | La disciplina solo registra hechos. NU-11 prohíbe importar `puntuacion` y `metricas` |
| 7 | Teclados móviles con caracteres raros | PO-6 y PO-10. Cualquier caso nuevo es `CARACTERES_INVALIDOS`, nunca un error del motor |

**Dependencias:**
- E3.1 cerrada (seguro).
- Tus decisiones DP-1 a DP-4. DP-5 a DP-9 tienen un valor por defecto que aplico salvo que digas otra cosa.
- No hacen falta servicios, paquetes ni datos externos.

---

## 9. Estado del repositorio al entregar esta propuesta

- `main` en `b6e00fc`, igual a `origin/main`.
- El único cambio en el árbol es este archivo nuevo, `docs/revision/propuesta-e3.2.md`, sin commitear.
- No se modificó código ni documentación, ni se crearon commits.
