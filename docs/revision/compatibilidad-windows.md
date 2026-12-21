# Corrección de rutas en Windows: informe

**Fecha:** 2026-12-21 · **Commit de la corrección:** 3648959 · **Base:** ab2d6df · **Estado:** sigue dentro de la revisión de E0/E1; no se tocó E2.

## 1. Causa

`new URL("../../", import.meta.url).pathname` devuelve una ruta de URL, no una ruta del sistema:
- **En Windows** da `/C:/Users/...`. Al combinarla con `node:path` queda `C:\C:\...`, que es el error que encontraste.
- **En cualquier sistema**, los espacios quedan como `%20`. Una carpeta como `C:\Users\Mi Usuario\` también fallaba, y en Linux pasaba lo mismo con espacios.

## 2. Dónde estaba el problema (revisión de todo el repo)

| Archivo | Problema | Corrección |
|---|---|---|
| `tools/content/validator.test.ts` | `raiz` con `.pathname` (el que reportaste) | Usa `RAIZ` de `rutas.ts` |
| `tools/content/validate.ts` | **El mismo error** en `raiz`: la línea de comandos tampoco andaba en Windows | Usa `RAIZ` de `rutas.ts` |
| `tools/content/validate.ts` | `relative(...).split("/")`: en Windows el separador es `\`, así que nunca reconocía la carpeta del día y se salteaba la regla "fecha = carpeta" | Nueva función `carpetaDeDia` con `node:path` |
| `tools/content/validator.ts` | Lectura de TSV con `split("\n")`: con finales de línea de Windows (CRLF), una línea vacía `\r` rompía la lectura | `split(/\r?\n/)` + `.gitattributes` con `eol=lf` |
| `tools/dictionary/build.py` | Sin problema: recibe las rutas por argumento | — |
| Scripts de `package.json` | Sin problema: rutas relativas, ejecutadas desde la raíz | — |

Nuevo archivo `tools/content/rutas.ts`: es el único lugar donde se resuelve la raíz (`fileURLToPath`). También contiene `carpetaDeDia`, que acepta `path.win32` o `path.posix` para poder probarla desde cualquier sistema.

## 3. Comprobaciones contra regresiones (6 pruebas nuevas)

| Prueba | Qué impide |
|---|---|
| raizDesde con URLs de Windows | Que vuelva la unidad duplicada. Además documenta el error original: `.pathname` da `/C:/...` |
| Los espacios no quedan como %20 | Rutas con espacios en Windows y Linux |
| RAIZ es absoluta, real y contiene package.json | Que la raíz no exista, esté codificada o tenga la unidad mal formada |
| carpetaDeDia con separadores de Windows y Linux | Que vuelva el `split("/")` |
| Ningún archivo usa `.pathname` para rutas | **Prueba estática:** revisa todo el código que versiona git. La verifiqué agregando un archivo con el patrón prohibido: la prueba falló y señaló `tools/content/_trampa.ts:1`. Después borré el archivo |
| Archivos con CRLF se leen igual | TSV con finales de línea de Windows y existencia de `.gitattributes` |

Además, **GitHub Actions** (`.github/workflows/pruebas.yml`) corre `npm test` en `ubuntu-latest` y `windows-latest` en cada push a `main`, en cada pull request y a mano.

**Costo:** usa lo incluido en el plan Free de GitHub para repos privados, que son USD 12 por mes de cómputo. Windows cuesta USD 0,010 por minuto y Linux USD 0,006 ([GitHub](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). Cada push usa unos 2 minutos facturados, alrededor de USD 0,016, así que alcanza para unos 750 pushes por mes. Sin un medio de pago cargado, al agotarse se bloquea y no cobra (seguro según la fuente). Si preferís no usarlo, se borra el archivo y listo.

## 4. Resultados

### 4.1. Linux, con el diccionario real: 51 de 51

```
✔ normalizar quita tildes y diéresis pero conserva la ñ (0.920762ms)
✔ un desafío correcto en revisión no tiene hallazgos (con historial completo) (0.952966ms)
✔ aprobar sin revisión humana es error (0.251773ms)
✔ Claude no puede aprobar, ni en el historial ni en la revisión (0.279901ms)
✔ con revisión humana el aprobado es válido (0.156388ms)
✔ saltar de borrador a programado es una transición no permitida (0.222059ms)
✔ el estado debe coincidir con el último del historial (0.131913ms)
✔ falta un campo obligatorio (0.210825ms)
✔ palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada, bloqueada o inexistente (0.680044ms)
✔ conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos (0.377442ms)
✔ constructor completo: sin errores; avisos de revisión manual y de palabras fuera de lista (0.598918ms)
✔ punto 20: el aviso de fuera de lista no suma las excluidas a propósito (0.164011ms)
✔ constructor: una palabra frecuente posible sin decidir es error (0.144125ms)
✔ constructor: la palabra bloqueada tiene que estar excluida explícitamente (0.159556ms)
✔ constructor: fuera del objetivo editorial es aviso; fuera del rango admitido es error (0.287252ms)
✔ constructor: sin la central, letras fuera del panel, inexistente y panel incompleto (0.307134ms)
✔ contrarreloj: anagrama con otra solución frecuente es error (0.222456ms)
✔ contrarreloj: anagrama mal armado o sin desordenar es error (0.171673ms)
✔ contrarreloj: alternativa rara es solo aviso (0.104516ms)
✔ contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones (0.59355ms)
✔ contrarreloj: pocos ejercicios y dificultad que baja son avisos (0.106722ms)
✔ una fecha con menos de 4 disciplinas es error (0.149544ms)
✔ disciplina desconocida es error (0.057884ms)
✔ punto 7: id duplicado entre desafíos validados es error, una sola vez (0.089762ms)
✔ punto 7: id duplicado contra el contexto (otro archivo) también es error (0.068104ms)
✔ punto 8: formato y fecha real (0.088996ms)
✔ punto 8: la fecha debe coincidir con la carpeta (0.109329ms)
✔ punto 8: programado con fecha pasada es error; hoy es válido; usado futuro es error (0.774211ms)
✔ punto 8: en revisión con fecha pasada es solo aviso (0.236145ms)
✔ punto 5: repetir la palabra oculta dentro de 365 días es error (registro) (0.263563ms)
✔ punto 5: pasados 365 días no es repetición (0.23633ms)
✔ punto 5: también choca con otra palabra programada en el contenido, antes o después (0.19569ms)
✔ punto 5: los rechazados no cuentan como uso (0.201335ms)
✔ punto 5: sin historial avisa que no puede verificar, no asume que no hay repetición (0.362092ms)
✔ punto 5: historial parcial avisa cuántos días faltan (0.277438ms)
✔ punto 5: sin fecha avisa coincidencias y que se verifica al programar (2.303816ms)
✔ punto 6: menos de 14 días programados es aviso, nunca error (0.214748ms)
✔ punto 6: 14 días completos no avisan; un día incompleto o pasado no cuenta (0.66389ms)
✔ utilidades de fecha: diferencia y suma en UTC (0.05639ms)
✔ punto 19: no se versionan datos derivados del diccionario real (según git) (121.435129ms)
✔ punto 21: la configuración de prueba está separada y es completa (0.4798ms)
✔ decisiones de Mariano 2026-12-21 reflejadas en la configuración real (0.119592ms)
✔ la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión, sin aprobaciones y con 26 soluciones (0.646502ms)
✔ integración: la muestra del 2027-01-04 pasa sin errores por la línea de comandos (2812.985012ms)
✔ integración: el ejemplo con errores falla por la línea de comandos (2837.424161ms)
✔ rutas: raizDesde convierte URLs de Windows sin duplicar la unidad (1.20176ms)
✔ rutas: los espacios no quedan como %20 (Windows y Linux) (0.212259ms)
✔ rutas: RAIZ es absoluta, real y contiene package.json (0.187116ms)
✔ rutas: carpetaDeDia funciona con separadores de Windows y de Linux (0.283859ms)
✔ rutas: ningún archivo de código usa .pathname para obtener rutas del sistema (47.736817ms)
✔ archivos con finales de línea de Windows (CRLF) se leen igual (0.225678ms)
ℹ tests 51
ℹ suites 0
ℹ pass 51
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5934.080861
exit=0
```

### 4.2. Linux, sin el diccionario real: 49 pasan y 2 se saltean

```
ℹ tests 51
ℹ suites 0
ℹ pass 49
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms 293.888405
exit=0
```

### 4.3. Windows real (GitHub Actions, windows-latest, Node v22.24.0): 49 pasan y 2 se saltean

Corrida [50822995385](https://github.com/marianopostolov/juego-palabras/actions/runs/50822995385) sobre 3648959: **éxito en ubuntu-latest y en windows-latest.** Las 2 salteadas son las de integración, porque el diccionario real no está en GitHub, a propósito.

```
ok 1 - normalizar quita tildes y diéresis pero conserva la ñ
ok 2 - un desafío correcto en revisión no tiene hallazgos (con historial completo)
ok 3 - aprobar sin revisión humana es error
ok 4 - Claude no puede aprobar, ni en el historial ni en la revisión
ok 5 - con revisión humana el aprobado es válido
ok 6 - saltar de borrador a programado es una transición no permitida
ok 7 - el estado debe coincidir con el último del historial
ok 8 - falta un campo obligatorio
ok 9 - palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada, bloqueada o inexistente
ok 10 - conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos
ok 11 - constructor completo: sin errores; avisos de revisión manual y de palabras fuera de lista
ok 12 - punto 20: el aviso de fuera de lista no suma las excluidas a propósito
ok 13 - constructor: una palabra frecuente posible sin decidir es error
ok 14 - constructor: la palabra bloqueada tiene que estar excluida explícitamente
ok 15 - constructor: fuera del objetivo editorial es aviso; fuera del rango admitido es error
ok 16 - constructor: sin la central, letras fuera del panel, inexistente y panel incompleto
ok 17 - contrarreloj: anagrama con otra solución frecuente es error
ok 18 - contrarreloj: anagrama mal armado o sin desordenar es error
ok 19 - contrarreloj: alternativa rara es solo aviso
ok 20 - contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones
ok 21 - contrarreloj: pocos ejercicios y dificultad que baja son avisos
ok 22 - una fecha con menos de 4 disciplinas es error
ok 23 - disciplina desconocida es error
ok 24 - punto 7: id duplicado entre desafíos validados es error, una sola vez
ok 25 - punto 7: id duplicado contra el contexto (otro archivo) también es error
ok 26 - punto 8: formato y fecha real
ok 27 - punto 8: la fecha debe coincidir con la carpeta
ok 28 - punto 8: programado con fecha pasada es error; hoy es válido; usado futuro es error
ok 29 - punto 8: en revisión con fecha pasada es solo aviso
ok 30 - punto 5: repetir la palabra oculta dentro de 365 días es error (registro)
ok 31 - punto 5: pasados 365 días no es repetición
ok 32 - punto 5: también choca con otra palabra programada en el contenido, antes o después
ok 33 - punto 5: los rechazados no cuentan como uso
ok 34 - punto 5: sin historial avisa que no puede verificar, no asume que no hay repetición
ok 35 - punto 5: historial parcial avisa cuántos días faltan
ok 36 - punto 5: sin fecha avisa coincidencias y que se verifica al programar
ok 37 - punto 6: menos de 14 días programados es aviso, nunca error
ok 38 - punto 6: 14 días completos no avisan; un día incompleto o pasado no cuenta
ok 39 - utilidades de fecha: diferencia y suma en UTC
ok 40 - punto 19: no se versionan datos derivados del diccionario real (según git)
ok 41 - punto 21: la configuración de prueba está separada y es completa
ok 42 - decisiones de Mariano 2026-12-21 reflejadas en la configuración real
ok 43 - la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión, sin aprobaciones y con 26 soluciones
ok 44 - integración: la muestra del 2027-01-04 pasa sin errores por la línea de comandos # SKIP data/dicc.tsv no existe (se genera con tools/dictionary)
ok 45 - integración: el ejemplo con errores falla por la línea de comandos # SKIP data/dicc.tsv no existe (se genera con tools/dictionary)
ok 46 - rutas: raizDesde convierte URLs de Windows sin duplicar la unidad
ok 47 - rutas: los espacios no quedan como %20 (Windows y Linux)
ok 48 - rutas: RAIZ es absoluta, real y contiene package.json
ok 49 - rutas: carpetaDeDia funciona con separadores de Windows y de Linux
ok 50 - rutas: ningún archivo de código usa .pathname para obtener rutas del sistema
ok 51 - archivos con finales de línea de Windows (CRLF) se leen igual
```

### 4.4. Muestra del 04/01

Sin cambios respecto de ab2d6df: 0 errores y los mismos 4 avisos esperados.

## 5. Lo que queda sin cubrir

- **Las 2 pruebas de integración nunca corrieron en Windows**, porque necesitan `data/dicc.tsv`, que no se sube. Si querés cubrirlas, generá el diccionario en tu máquina (`tools/dictionary/README.md`) y corré `npm test`: tienen que pasar 51.
- **`build.py` no se probó en Windows.** Necesita `unmunch` (hunspell-tools), que en Windows no viene; lo más simple es generar el diccionario con WSL o en Linux.
- Las pruebas pasan de **45 a 51**: 39 unitarias del validador, 6 de compatibilidad, 4 del repositorio y 2 de integración.
