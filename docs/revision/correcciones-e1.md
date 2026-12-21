# Correcciones de E1: entrega para revisión

**Fecha:** 2026-12-21 · **Base:** commit 06b8d05 · **Estado:** para revisión de Mariano. E0/E1 siguen sin aprobar; no se tocó E2.

Entorno: Node v22.23.5, Linux. Diccionario real `data/dicc.tsv`, fuera de git (SHA-256, primeros 16 caracteres: `7fa8ba3e0d37db80`).

## 1. Cambios realizados

**Decisiones aplicadas**
- `content/config.json`: `frecuencia_minima_constructor` 3,4 → **3,6**. Se reemplazó `constructor_aviso_si_mas_de` por `constructor_objetivo: [20, 30]`, que es un aviso, no un bloqueo. Se agregó `constructor_margen_revision_manual: 0.5`.
- Muestra del 04/01, Constructor: de 36 a **26 soluciones**. Salen pileta, opto, paleta, topo, patata, pleito, popa, pillo, opio y apta. Quedan como candidatas a revisión manual; no se incorporaron automáticamente.
- Mensaje del Constructor para palabras existentes fuera de la lista: «Existe, pero no está en la lista de hoy». Queda documentado. El comportamiento lo implementa el motor en E3.
- Formas con pronombres pegados: registradas como decisión D11. Se aplican en E3, porque son reglas del intento del jugador, no del contenido.
- `docs/decisiones.md`: se agregaron las decisiones D9 a D12. `docs/contenido/sistema-editorial.md` está actualizado.

**Correcciones técnicas**

| Punto | Cambio |
|---|---|
| 5. No repetición en 365 días | Nuevo `content/historial/registro.json`, con `desde` en `null` porque no hay historial. Compara la palabra contra el registro y contra todo el contenido con fecha, antes y después; no cuenta los rechazados. Repetir dentro de la ventana es **error**. Si el registro no cubre los 365 días, da **aviso** de que no se puede verificar o de cuántos días faltan. Sin fecha: avisa coincidencias y que se verifica al programar |
| 6. Colchón de 14 días | Cuenta los días futuros con las 4 disciplinas en estado "programado". Si son menos de 14, da **aviso**; nunca error |
| 7. Ids únicos | Error si un id aparece más de una vez en todo el contenido. La línea de comandos usa `content/` entero como contexto |
| 8. Fechas | Formato AAAA-MM-DD y fecha real (rechaza 2027-02-29). Debe coincidir con la carpeta `content/dias/AAAA-MM-DD`. "Programado" con fecha pasada: error (hoy es válido). "Usado" con fecha futura: error. Borrador, en revisión o aprobado con fecha pasada: aviso. `--hoy` permite fijar la fecha |
| 19. Prueba de datos derivados | Pregunta a git (`git ls-files --cached --others --exclude-standard`), así que respeta `.gitignore` y detecta lo que se versionaría con `git add -A`. Agrega extensiones `.csv` y `.dat`, verifica con `git check-ignore` que `data/` esté ignorado y que el diccionario de prueba sea chico |
| 20. Conteo del aviso | Separa "existen fuera de la lista" de "excluidas a propósito". Además, nuevo aviso con las palabras cercanas al umbral para revisión manual |
| 21. Configuración de prueba | Nuevos `fixtures/config-prueba.json` y `fixtures/bloqueadas-prueba.tsv`. Las pruebas unitarias ya no leen la configuración ni la lista reales. Una prueba exige que las dos configuraciones tengan las mismas claves |

**Otros cambios**
- El validador quedó separado en `validar(desafíos, diccionario, bloqueadas, config, opciones)`, con `hoy`, `registro`, `contexto` y `carpeta` inyectables.
- Las pruebas de integración ahora ejecutan la línea de comandos real en lugar de llamar a la función.

## 2. Resultado completo de las pruebas

### 2.1. Con el diccionario real

```
✔ normalizar quita tildes y diéresis pero conserva la ñ (1.176965ms)
✔ un desafío correcto en revisión no tiene hallazgos (con historial completo) (1.37603ms)
✔ aprobar sin revisión humana es error (0.333455ms)
✔ Claude no puede aprobar, ni en el historial ni en la revisión (0.240602ms)
✔ con revisión humana el aprobado es válido (0.154319ms)
✔ saltar de borrador a programado es una transición no permitida (0.757838ms)
✔ el estado debe coincidir con el último del historial (0.174834ms)
✔ falta un campo obligatorio (0.100953ms)
✔ palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada, bloqueada o inexistente (1.506419ms)
✔ conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos (0.429662ms)
✔ constructor completo: sin errores; avisos de revisión manual y de palabras fuera de lista (0.65594ms)
✔ punto 20: el aviso de fuera de lista no suma las excluidas a propósito (0.260833ms)
✔ constructor: una palabra frecuente posible sin decidir es error (0.216788ms)
✔ constructor: la palabra bloqueada tiene que estar excluida explícitamente (0.118873ms)
✔ constructor: fuera del objetivo editorial es aviso; fuera del rango admitido es error (0.371312ms)
✔ constructor: sin la central, letras fuera del panel, inexistente y panel incompleto (0.456846ms)
✔ contrarreloj: anagrama con otra solución frecuente es error (0.248751ms)
✔ contrarreloj: anagrama mal armado o sin desordenar es error (0.123722ms)
✔ contrarreloj: alternativa rara es solo aviso (0.096394ms)
✔ contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones (0.146434ms)
✔ contrarreloj: pocos ejercicios y dificultad que baja son avisos (0.744839ms)
✔ una fecha con menos de 4 disciplinas es error (0.196354ms)
✔ disciplina desconocida es error (0.067079ms)
✔ punto 7: id duplicado entre desafíos validados es error, una sola vez (0.102675ms)
✔ punto 7: id duplicado contra el contexto (otro archivo) también es error (0.267139ms)
✔ punto 8: formato y fecha real (0.143137ms)
✔ punto 8: la fecha debe coincidir con la carpeta (0.121016ms)
✔ punto 8: programado con fecha pasada es error; hoy es válido; usado futuro es error (2.958176ms)
✔ punto 8: en revisión con fecha pasada es solo aviso (0.183031ms)
✔ punto 5: repetir la palabra oculta dentro de 365 días es error (registro) (0.251885ms)
✔ punto 5: pasados 365 días no es repetición (0.304553ms)
✔ punto 5: también choca con otra palabra programada en el contenido, antes o después (0.212024ms)
✔ punto 5: los rechazados no cuentan como uso (0.175966ms)
✔ punto 5: sin historial avisa que no puede verificar, no asume que no hay repetición (0.41225ms)
✔ punto 5: historial parcial avisa cuántos días faltan (0.265045ms)
✔ punto 5: sin fecha avisa coincidencias y que se verifica al programar (0.116746ms)
✔ punto 6: menos de 14 días programados es aviso, nunca error (0.97678ms)
✔ punto 6: 14 días completos no avisan; un día incompleto o pasado no cuenta (0.79996ms)
✔ utilidades de fecha: diferencia y suma en UTC (0.072875ms)
✔ punto 19: no se versionan datos derivados del diccionario real (según git) (134.480098ms)
✔ punto 21: la configuración de prueba está separada y es completa (0.388094ms)
✔ decisiones de Mariano 2026-12-21 reflejadas en la configuración real (0.089794ms)
✔ la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión, sin aprobaciones y con 26 soluciones (0.787717ms)
✔ integración: la muestra del 2027-01-04 pasa sin errores por la línea de comandos (2826.188179ms)
✔ integración: el ejemplo con errores falla por la línea de comandos (2778.806942ms)
ℹ tests 45
ℹ suites 0
ℹ pass 45
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5871.274473
exit=0
```

### 2.2. Sin el diccionario real (lo que vas a ver vos)

```
✔ normalizar quita tildes y diéresis pero conserva la ñ (0.945459ms)
✔ un desafío correcto en revisión no tiene hallazgos (con historial completo) (1.086965ms)
✔ aprobar sin revisión humana es error (0.347412ms)
✔ Claude no puede aprobar, ni en el historial ni en la revisión (0.260467ms)
✔ con revisión humana el aprobado es válido (0.161795ms)
✔ saltar de borrador a programado es una transición no permitida (0.293215ms)
✔ el estado debe coincidir con el último del historial (0.209294ms)
✔ falta un campo obligatorio (0.100032ms)
✔ palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada, bloqueada o inexistente (0.763747ms)
✔ conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos (0.473669ms)
✔ constructor completo: sin errores; avisos de revisión manual y de palabras fuera de lista (0.424515ms)
✔ punto 20: el aviso de fuera de lista no suma las excluidas a propósito (0.289413ms)
✔ constructor: una palabra frecuente posible sin decidir es error (0.158551ms)
✔ constructor: la palabra bloqueada tiene que estar excluida explícitamente (0.10882ms)
✔ constructor: fuera del objetivo editorial es aviso; fuera del rango admitido es error (0.273566ms)
✔ constructor: sin la central, letras fuera del panel, inexistente y panel incompleto (0.432686ms)
✔ contrarreloj: anagrama con otra solución frecuente es error (0.241248ms)
✔ contrarreloj: anagrama mal armado o sin desordenar es error (0.124014ms)
✔ contrarreloj: alternativa rara es solo aviso (0.0924ms)
✔ contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones (0.140978ms)
✔ contrarreloj: pocos ejercicios y dificultad que baja son avisos (0.676308ms)
✔ una fecha con menos de 4 disciplinas es error (0.163278ms)
✔ disciplina desconocida es error (0.058987ms)
✔ punto 7: id duplicado entre desafíos validados es error, una sola vez (0.10018ms)
✔ punto 7: id duplicado contra el contexto (otro archivo) también es error (0.126928ms)
✔ punto 8: formato y fecha real (0.10734ms)
✔ punto 8: la fecha debe coincidir con la carpeta (0.114997ms)
✔ punto 8: programado con fecha pasada es error; hoy es válido; usado futuro es error (0.652394ms)
✔ punto 8: en revisión con fecha pasada es solo aviso (0.198797ms)
✔ punto 5: repetir la palabra oculta dentro de 365 días es error (registro) (0.25259ms)
✔ punto 5: pasados 365 días no es repetición (0.169889ms)
✔ punto 5: también choca con otra palabra programada en el contenido, antes o después (0.167997ms)
✔ punto 5: los rechazados no cuentan como uso (0.217214ms)
✔ punto 5: sin historial avisa que no puede verificar, no asume que no hay repetición (0.399827ms)
✔ punto 5: historial parcial avisa cuántos días faltan (0.248396ms)
✔ punto 5: sin fecha avisa coincidencias y que se verifica al programar (0.107541ms)
✔ punto 6: menos de 14 días programados es aviso, nunca error (0.835094ms)
✔ punto 6: 14 días completos no avisan; un día incompleto o pasado no cuenta (0.714967ms)
✔ utilidades de fecha: diferencia y suma en UTC (0.058776ms)
✔ punto 19: no se versionan datos derivados del diccionario real (según git) (128.296813ms)
✔ punto 21: la configuración de prueba está separada y es completa (0.359686ms)
✔ decisiones de Mariano 2026-12-21 reflejadas en la configuración real (0.080438ms)
✔ la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión, sin aprobaciones y con 26 soluciones (0.316238ms)
﹣ integración: la muestra del 2027-01-04 pasa sin errores por la línea de comandos (0.046862ms) # data/dicc.tsv no existe (se genera con tools/dictionary)
﹣ integración: el ejemplo con errores falla por la línea de comandos (0.027057ms) # data/dicc.tsv no existe (se genera con tools/dictionary)
ℹ tests 45
ℹ suites 0
ℹ pass 43
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms 243.583037
exit=0
```

## 3. Casos nuevos para las siete correcciones

| Punto | Pruebas |
|---|---|
| 5 | Repetición a 125 días contra el registro es error · a más de 365 días no es repetición · choca con una palabra programada después en el contenido (148 días) · los rechazados no cuentan · sin registro o con `desde: null` avisa que no puede verificar · registro parcial avisa que faltan 178 días · sin fecha avisa la coincidencia con el id del registro |
| 6 | Sin días programados: un aviso, cero errores · 14 días completos no avisan · un día al que le falta una disciplina no cuenta (quedan 13) · el día de hoy no cuenta como futuro (quedan 13) |
| 7 | Id duplicado entre los validados: un solo error · id duplicado contra otro archivo del contexto: error |
| 8 | Fechas válidas e inválidas (29/02 en año no bisiesto y bisiesto, mes 13, dd/mm/aaaa, sin ceros, vacío, null) · fecha distinta de la carpeta y carpeta sin fecha · programado ayer: error; programado hoy: válido; usado futuro: error · en revisión con fecha pasada: aviso · utilidades de suma y diferencia de días |
| 19 | La prueba de datos derivados pregunta a git, verifica `check-ignore` de `data/` y el tamaño del diccionario de prueba |
| 20 | Mensaje exacto: 2 fuera de lista + 1 excluida a propósito, contadas por separado · aviso de revisión manual (pileta, 3,4) |
| 21 | La configuración de prueba tiene las mismas claves que la real · las decisiones D9 y D12 figuran en la configuración real |
| Decisiones | Objetivo editorial 20-30 como aviso, rango 15-40 como error · la muestra tiene 26 soluciones |

Total: de 26 a **45 pruebas**. Son 39 unitarias, 4 del repositorio y 2 de integración. Las 26 originales se mantienen, adaptadas a la configuración de prueba y a la firma nueva.

## 4. Validación de la muestra del 04/01 con el diccionario real

`node --experimental-strip-types --no-warnings tools/content/validate.ts data/dicc.tsv content/dias/2027-01-04 --hoy 2026-12-21`

```
Hoy (UTC): 2026-12-21 · validados: 4 · contexto: 7

# Reporte del validador editorial

| id | disciplina | estado | fecha | errores | avisos |
|---|---|---|---|---|---|
| cx-0001 | conexiones | en-revision | 2027-01-04 | ✅ | 0 |
| co-0001 | constructor | en-revision | 2027-01-04 | ✅ | 2 |
| cr-0001 | contrarreloj | en-revision | 2027-01-04 | ✅ | 0 |
| po-0001 | palabra-oculta | en-revision | 2027-01-04 | ✅ | 1 |

## Hallazgos

- **AVISO** `co-0001`: 27 palabras entre 3.1 y 3.6 para revisión manual: pileta, opto, paleta, topo, patata, pleito, popa, pillo, opio, pepa, apta, papeleo, pela, apatia, peleo, papal, pilla, pita, papeleta, opta, apela, paella, tape, pope, tapete, apio, pele
- **AVISO** `co-0001`: 282 palabras existen pero no están en la lista (el juego responde "Existe, pero no está en la lista de hoy"); además hay 7 excluidas a propósito
- **AVISO** `po-0001`: no se puede verificar la no repetición en 365 días: no hay historial de palabras usadas
- **AVISO** `colchon`: hay 0 días futuros programados con las 4 disciplinas; el mínimo es 14

exit=0
```

Lectura: **0 errores y 4 avisos, todos esperados.**
1. Son 27 palabras para revisión manual. Vos decidís si alguna entra, siempre dentro de 20-30.
2. Hay 282 palabras que existen fuera de la lista, contadas aparte de las 7 excluidas. Antes eran 279 con las excluidas mezcladas; ahora entran además las 10 que salieron al subir el umbral.
3. No se puede verificar la repetición porque no hay historial.
4. El colchón está en 0 días porque no hay nada programado.

## 5. Datos derivados del diccionario

- Archivos de datos versionados: solo `content/listas/bloqueadas.tsv` (5 palabras escritas a mano), `tools/content/fixtures/bloqueadas-prueba.tsv` (1) y `tools/content/fixtures/diccionario-prueba.tsv` (28 palabras inventadas con frecuencias ficticias).
- `git check-ignore -v data/dicc.tsv` → `.gitignore:3:data/`.
- El archivo versionado más grande es `tools/content/validator.test.ts` (23 KB). El repo tiene 30 archivos y unos 100 KB.
- La prueba del punto 19 lo verifica en cada corrida.
- **Matiz honesto:** las listas de soluciones de la muestra (26 palabras) y los avisos de los reportes se eligieron con ayuda de las frecuencias de wordfreq. Son una selección editorial nuestra, no una copia de datos; no incluyen ningún valor de frecuencia (probable, es mi interpretación de CC BY-SA; ver el informe de licencias).
