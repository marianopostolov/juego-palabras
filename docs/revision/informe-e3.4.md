# Informe de E3.4: Constructor

**Fecha:** 2026-12-22

**Base:** E2 v0.6, más las enmiendas de E3.1, E3.2, E3.3 y E3.4 (`docs/e2-enmiendas-e3.4.md`). La propuesta aprobada es `docs/revision/propuesta-e3.4.md`.

**Estado:** entregado para revisión. No incluye E3.5 ni el adaptador de E3.8.

## 1. Diagnóstico final

Constructor quedó integrado sin tocar el núcleo, la huella, el texto, el léxico ni las otras disciplinas. El esquema 1 (`ESQUEMA_1.constructor`) se usa tal como estaba desde E3.1.

**La disciplina no usa léxico (R-8).** Para clasificar cada envío se basa en dos conjuntos cerrados que llegan en la definición:
- **`lista`:** las palabras que puntúan.
- **`fueraDeLista`:** las que existen pero no puntúan.

No tiene intentos, vidas ni penalidades.

Hubo una sola sorpresa técnica, y no exigió cambiar ningún contrato. El estado de la disciplina tiene que poder serializarse en JSON, porque el núcleo lo compara como JSON (`CACHE_DISTINTA`). Por eso guarda `lista` y `fueraDeLista` como listas ordenadas con `compararCadenas`, y no como `Set`.

## 2. Commits

| Commit | Responsabilidad |
|---|---|
| `f28dcd8` | **Documentación.** Incluye `docs/e2-enmiendas-e3.4.md`, con las enmiendas O-1 a O-8. O-1 es la corrección K-1: E1 no se modifica y `fueraDeLista` pasa a ser responsabilidad del adaptador de E3.8. También agrega `docs/revision/propuesta-e3.4.md`, idéntica a la entregada (md5 `6ae0f81a…`). |
| Este commit | **Implementación de E3.4**, sus pruebas y este informe. |

`docs/e2-diseno-motor.md` no cambió (md5 `de05cd62…`).

## 3. Implementación y decisiones aplicadas

**Acción.** La acción es exactamente `{ palabra: <cadena> }`. Para compararla se usa `normalizar(palabra.trim())`. Esa normalización:
- ignora mayúsculas, tildes y diéresis;
- trata la ñ como una letra distinta de la n;
- cuenta el largo en letras.

**Orden de verificación (O-4):**
1. `ACCION_INVALIDA`
2. `MUY_CORTA`
3. `FALTA_CENTRAL`
4. `LETRA_FUERA`
5. `YA_ENCONTRADA`
6. `PALABRA_ENCONTRADA`
7. `FUERA_DE_LISTA`
8. `NO_EXISTE`

Solo `PALABRA_ENCONTRADA` genera un evento: es de tipo 3, o finalizadora `completa` si es la última. Todo lo demás es un rechazo de tipo 1: no genera evento, no da puntos, no penaliza y deja la partida idéntica.

**Decisiones aplicadas:**
- **DCO-1:** E1 no se tocó. El motor recibe el esquema 1 y E3.8 calculará `fueraDeLista` (O-1).
- **DCO-2:** las palabras excluidas a propósito están en `fueraDeLista` y responden `FUERA_DE_LISTA`. No existe un código `BLOQUEADA`. CO-18 verifica que el resultado sea idéntico al de cualquier otra palabra fuera de lista.
- **DCO-3:** la práctica se ve igual que la diaria. La vista pública nunca incluye las pendientes, `fueraDeLista` ni su tamaño (CO-6, CO-21 y CO-23).

**Condiciones técnicas:**
- **Largo:** no hay máximo. El mínimo es la constante `LARGO_MINIMO` en `codigos.ts`, que usan los parámetros oficiales y la validación del contenido.
- **Letras:** no existe un campo `letrasPermitidas`.
- **Cantidad de soluciones:** el rango de 20 a 30 no lo verifica el motor. Solo exige que la lista no esté vacía y la respeta tal como viene.

**Fin de la partida:** termina como `completa` al encontrar la última palabra (P-8), o por tiempo a los 60 s, cierre que hace el núcleo.

**Parámetros:** `{ duracionMs: 60000, largoMinimo: 4 }`, iguales en `diaria` y `practica`. `puntosAsegurados` queda en `null`.

## 4. Archivos

| Archivo | Estado |
|---|---|
| `docs/e2-enmiendas-e3.4.md` | Nuevo (`f28dcd8`) |
| `docs/revision/propuesta-e3.4.md` | Nuevo en git (`f28dcd8`), sin cambios |
| `packages/engine/src/disciplinas/constructor/{index,codigos,validacion,reglas,vista}.ts` | Nuevos |
| `packages/engine/test/ayuda-co.ts` | Nuevo. Panel de prueba inventado (`t o m a ñ n e`, central `a`) con 9 soluciones y 8 palabras fuera de lista: 2 enclíticos y 1 excluida |
| `packages/engine/test/constructor.test.ts` | Nuevo. Contiene CO-1 a CO-24 |
| `packages/engine/test/dependencias.test.ts` | +2 líneas: regla NU-11 para `disciplinas/constructor` (`nucleo`, `texto`, `contenido/huella`) |
| `docs/revision/informe-e3.4.md` | Nuevo: este informe |

**No se modificaron:**
- el núcleo, `contenido/huella`, `texto` ni `lexico`;
- Palabra oculta ni Conexiones;
- E1: tipos, validador y contenido;
- `content/`, `data/` ni `package.json`.

No se agregaron dependencias.

## 5. Pruebas

| Entorno | Antes (`b250b42`) | Ahora |
|---|---|---|
| Local, con `data/dicc.tsv` | 129 / 0 / 0 | **153 / 0 / 0** |
| Local, sin `data/dicc.tsv` | 127 / 2 / 0 | **151 / 2 / 0** |
| CI Linux | 127 / 2 / 0 | ver el mensaje de entrega |
| CI Windows | 127 / 2 / 0 | ver el mensaje de entrega |

Los resultados se leen como aprobadas / omitidas / fallidas.

**Cómo se verificaron las pruebas anteriores.** Comparé prueba por prueba, por nombre, la suite de `b250b42` (ejecutada en un worktree aparte) contra la actual, con y sin diccionario. Ninguna de las 129 cambió de estado y hay exactamente 24 nuevas: CO-1 a CO-24. Por lo tanto, E1, E3.1, E3.2 y E3.3 conservan sus resultados.

**Otras verificaciones:**
- `tsc` 5.7 en modo estricto no da errores.
- El reporte de `npm run content:validate` es idéntico byte a byte antes y después (md5 `e835ef96…`).

**Qué cubren las pruebas CO:**
- **Casos de juego:** casos normales; orden y precedencia de los códigos; letra central; letras repetidas; límites de largo; normalización; ñ frente a n; caracteres que no son letras.
- **Clasificación del envío:** palabras inexistentes, fuera de lista y excluidas; enclíticos; repetidas; acciones mal formadas.
- **Ciclo de la partida:** fin por `completa` y por tiempo; replay y coherencia (`EVENTO_NO_VALIDO`, `CIERRE_FALTANTE`, `CONTEXTO_INCOHERENTE`, `CACHE_DISTINTA` y `CONTENIDO_DISTINTO`).
- **Contenido y visibilidad:** huella; contenido inválido (19 casos); visibilidad pública en cada paso; práctica igual a diaria.
- **CO-22:** 500 partidas con semilla fija. Exige al menos 10 de cada final: completa, por tiempo y en curso.
- **CO-24:** prueba exhaustiva sobre los dos conjuntos.

**Lo que estas pruebas no validan.** Son pruebas del comportamiento del motor. No validan si las soluciones son accesibles, ni la dificultad, ni la experiencia de juego, ni que `fueraDeLista` esté completo con respecto al diccionario real. Eso último corresponde a E3.8.

**Windows local:** no lo puedo ejecutar desde acá. Lo esperado en tu máquina es 151 / 2 / 0 con Python 3 instalado, o 148 / 5 / 0 sin Python.

## 6. Limitaciones y riesgos pendientes

- **L-1:** las palabras encontradas se muestran sin tilde, porque la lista está normalizada. Está aceptado. Se aprecia en `papa` frente a `papá`.
- **R-1, para E3.8:** si `fueraDeLista` queda incompleto, una palabra que existe recibe `NO_EXISTE`. El adaptador debe usar el mismo criterio que `posibles` de E1 y comprobarlo con una prueba.
- **R-2, para E3.8:** `lista` se tiene que copiar de las `soluciones` editoriales y nunca derivarse del diccionario. El motor puntúa lo que reciba.
- **R-3, tamaño:** en la muestra del 04/01, `fueraDeLista` tendría unas 289 palabras, alrededor de 2,5 KB. Es aceptable.
- **R-4, prototipo:** la definición viaja completa al navegador.
- **Muestra del 04/01:** no se puede jugar en el motor hasta que exista el adaptador. Está aceptado (O-1).
- **Pendientes que siguen abiertos:** P-16 y P-17 (puntuación) y P-20 (backend).
