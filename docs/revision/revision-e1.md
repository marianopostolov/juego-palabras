# Revisión de E0/E1: pruebas, resultados, avisos y cobertura

**Fecha:** 2026-12-21 · **Commit revisado:** 8177156 · **Estado:** para revisión de Mariano. E0/E1 no están aprobados.

Entorno de la corrida: Node v22.23.5, Linux. Diccionario real `data/dicc.tsv` (fuera de git), generado el 2026-12-19 con RLA-ES (paquete Ubuntu `hunspell-es` 24.2.1) y wordfreq. SHA-256 (primeros 16): `7fa8ba3e0d37db80`.

---

## 1. Las 26 pruebas

Tipos:
- **Unitaria:** prueba la función `validar` en memoria, con el diccionario inventado de 27 palabras.
- **Repositorio:** lee archivos reales del repo (estructura y muestra), sin diccionario.
- **Integración:** usa el diccionario real. Se saltea si `data/dicc.tsv` no existe.

| # | Prueba | Tipo | Qué valida |
|---|---|---|---|
| 1 | normalizar quita tildes y diéresis pero conserva la ñ | Unitaria | camión→camion, pingüino→pinguino, año ≠ ano |
| 2 | un desafío correcto en revisión no tiene hallazgos | Unitaria | Control: un caso bueno no genera falsos positivos |
| 3 | aprobar sin revisión humana es error | Unitaria | Estado "aprobado" exige una revisión con resultado "aprobado" |
| 4 | Claude no puede aprobar | Unitaria | "claude" o "validador" no pueden aprobar, ni en el historial ni en revisiones |
| 5 | con revisión humana el aprobado es válido | Unitaria | Control positivo de la aprobación humana |
| 6 | saltar de borrador a programado | Unitaria | Transiciones de estado no permitidas |
| 7 | el estado debe coincidir con el historial | Unitaria | Coherencia entre estado e historial |
| 8 | falta un campo obligatorio | Unitaria | Campos obligatorios del sobre común |
| 9 | palabra oculta: 6 casos | Unitaria | Varias formas por tilde (cortes/cortés), poco frecuente, largo fuera de 4-7, no normalizada, bloqueada, inexistente |
| 10 | conexiones correcta | Unitaria | Control: 4×4 válido sin hallazgos |
| 11 | conexiones: 4 casos | Unitaria | Repetidas tras normalizar (UNO/Úno), grupo de 3, niveles inválidos, aviso sin señuelos |
| 12 | constructor completo | Unitaria | Lista completa sin errores; avisa las válidas fuera de lista |
| 13 | constructor: frecuente sin decidir | Unitaria | Error si falta una palabra frecuente posible (pelota) |
| 14 | constructor: bloqueada sin excluir | Unitaria | Una palabra bloqueada frecuente tiene que figurar en "excluidas" |
| 15 | constructor: 5 casos | Unitaria | Sin la letra central, letras fuera del panel, inexistente, cantidad fuera de 15-40, panel de 6 letras |
| 16 | contrarreloj: anagrama ambiguo | Unitaria | ESCUELA/SECUELA es error |
| 17 | contrarreloj: anagrama mal armado | Unitaria | Letras que no forman la respuesta (el caso LANAVET); anagrama sin desordenar |
| 18 | contrarreloj: alternativa rara | Unitaria | Una alternativa poco frecuente (tupirán) es solo aviso |
| 19 | contrarreloj: opciones | Unitaria | Respuesta fuera de opciones, opciones repetidas, menos de 3 opciones |
| 20 | contrarreloj: avisos | Unitaria | Pocos ejercicios; dificultad que baja |
| 21 | fecha con menos de 4 disciplinas | Unitaria | Cobertura diaria |
| 22 | disciplina desconocida | Unitaria | Rechaza disciplinas que no existen |
| 23 | no se versionan datos derivados | Repositorio | Sin archivos .tsv/.dic/.aff/.txt fuera de los 2 permitidos, ninguno de más de 200 KB, `data/` en .gitignore |
| 24 | la muestra del 04/01 tiene las 4 disciplinas | Repositorio | 4 archivos, en revisión, con la fecha correcta, sin aprobaciones |
| 25 | integración: la muestra pasa | Integración | Los 4 desafíos del 04/01 sin errores con el diccionario real |
| 26 | integración: el ejemplo con errores falla | Integración | Detecta aprobación de Claude, cortes/cortés, palabra sin central, escuela/secuela y respuesta fuera de opciones |

**Matiz:** las pruebas unitarias 2 a 22 usan el diccionario inventado, pero leen `content/config.json` y `content/listas/bloqueadas.tsv` reales. Si cambiás un umbral, puede fallar una prueba unitaria sin que haya un error en el validador. Lo anoto en §4.

## 2. Resultados completos

### 2.1. `npm test` con el diccionario real

```
✔ normalizar quita tildes y diéresis pero conserva la ñ (1.458069ms)
✔ un desafío correcto en revisión no tiene hallazgos (0.719765ms)
✔ aprobar sin revisión humana es error (0.272552ms)
✔ Claude no puede aprobar, ni en el historial ni en la revisión (0.176052ms)
✔ con revisión humana el aprobado es válido (0.151837ms)
✔ saltar de borrador a programado es una transición no permitida (0.099369ms)
✔ el estado debe coincidir con el último del historial (0.115163ms)
✔ falta un campo obligatorio (0.077273ms)
✔ palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada o bloqueada (0.40132ms)
✔ conexiones correcta no tiene hallazgos (0.883896ms)
✔ conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos (0.276793ms)
✔ constructor completo: sin errores, avisa las válidas fuera de lista (0.285396ms)
✔ constructor: una palabra frecuente posible sin decidir es error (0.14708ms)
✔ constructor: la palabra bloqueada tiene que estar excluida explícitamente (0.085673ms)
✔ constructor: sin la central, letras fuera del panel, inexistente, cantidad y panel (0.300095ms)
✔ contrarreloj: anagrama con otra solución frecuente es error (0.183665ms)
✔ contrarreloj: anagrama mal armado o sin desordenar es error (0.111746ms)
✔ contrarreloj: alternativa rara es solo aviso (0.072576ms)
✔ contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones (0.126417ms)
✔ contrarreloj: pocos ejercicios y dificultad que baja son avisos (0.094952ms)
✔ una fecha programada con menos de 4 disciplinas es error (0.068921ms)
✔ disciplina desconocida es error (0.058725ms)
✔ no se versionan datos derivados del diccionario real (1.778585ms)
✔ la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión y sin aprobaciones falsas (0.342502ms)
✔ integración: la muestra del 2027-01-04 pasa sin errores con el diccionario real (2472.396316ms)
✔ integración: el ejemplo con errores falla con el diccionario real (2794.179811ms)
ℹ tests 26
ℹ suites 0
ℹ pass 26
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5396.133361
exit=0
```

### 2.2. `npm test` sin el diccionario real (como lo vas a correr vos)

```
✔ normalizar quita tildes y diéresis pero conserva la ñ (1.780134ms)
✔ un desafío correcto en revisión no tiene hallazgos (0.746352ms)
✔ aprobar sin revisión humana es error (0.256371ms)
✔ Claude no puede aprobar, ni en el historial ni en la revisión (0.133186ms)
✔ con revisión humana el aprobado es válido (0.153109ms)
✔ saltar de borrador a programado es una transición no permitida (0.157763ms)
✔ el estado debe coincidir con el último del historial (0.143319ms)
✔ falta un campo obligatorio (0.083486ms)
✔ palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada o bloqueada (0.348612ms)
✔ conexiones correcta no tiene hallazgos (0.387597ms)
✔ conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos (0.957396ms)
✔ constructor completo: sin errores, avisa las válidas fuera de lista (0.34885ms)
✔ constructor: una palabra frecuente posible sin decidir es error (0.162147ms)
✔ constructor: la palabra bloqueada tiene que estar excluida explícitamente (0.088626ms)
✔ constructor: sin la central, letras fuera del panel, inexistente, cantidad y panel (0.259199ms)
✔ contrarreloj: anagrama con otra solución frecuente es error (0.192708ms)
✔ contrarreloj: anagrama mal armado o sin desordenar es error (0.088231ms)
✔ contrarreloj: alternativa rara es solo aviso (0.077268ms)
✔ contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones (0.132257ms)
✔ contrarreloj: pocos ejercicios y dificultad que baja son avisos (0.100067ms)
✔ una fecha programada con menos de 4 disciplinas es error (0.069304ms)
✔ disciplina desconocida es error (0.063335ms)
✔ no se versionan datos derivados del diccionario real (1.623117ms)
✔ la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión y sin aprobaciones falsas (0.299816ms)
﹣ integración: la muestra del 2027-01-04 pasa sin errores con el diccionario real (0.046132ms) # data/dicc.tsv no existe (se genera con tools/dictionary)
﹣ integración: el ejemplo con errores falla con el diccionario real (0.031541ms) # data/dicc.tsv no existe
ℹ tests 26
ℹ suites 0
ℹ pass 24
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms 92.442982
exit=0
```

### 2.3. Validación de la muestra del 04/01 con el diccionario real

`node --experimental-strip-types --no-warnings tools/content/validate.ts data/dicc.tsv content/dias/2027-01-04`

```
# Reporte del validador editorial

| id | disciplina | estado | fecha | errores | avisos |
|---|---|---|---|---|---|
| cx-0001 | conexiones | en-revision | 2027-01-04 | ✅ | 0 |
| co-0001 | constructor | en-revision | 2027-01-04 | ✅ | 2 |
| cr-0001 | contrarreloj | en-revision | 2027-01-04 | ✅ | 0 |
| po-0001 | palabra-oculta | en-revision | 2027-01-04 | ✅ | 0 |

## Hallazgos

- **AVISO** `co-0001`: 36 soluciones: probablemente demasiadas para 60 s
- **AVISO** `co-0001`: 279 palabras válidas del diccionario no están en la lista: definir qué responde el juego si alguien las escribe

exit=0
```

**Un hallazgo de esta corrida:** la primera vez que la hice, la prueba 23 falló. El motivo fue que guardé la salida en `docs/revision/*.txt`, dentro del repo, y la prueba lo detectó como posible dato derivado. Es la prueba haciendo su trabajo, pero también muestra un defecto: revisa la carpeta entera y no solo lo que está en git (ver §4, punto 19). La salida definitiva quedó en este documento.

## 3. Los dos avisos del Constructor

### Aviso 1: "36 soluciones: probablemente demasiadas para 60 s"

**Qué significa:** el umbral de aviso es 30 (`constructor_aviso_si_mas_de`). Con 36 palabras en 60 segundos, el mejor jugador necesitaría una palabra cada 1,7 s. Es probable que nadie llegue a la mitad y que el progreso "12 de 36" se lea como un fracaso (probable; se confirma con jugadores en E4).

**Por qué hay 36:** la lista toma las palabras con frecuencia de 3,4 o más, y además incluí a mano "apta" (3,35).

Cantidad de soluciones de este panel según el umbral (sin las 7 excluidas):

| Umbral de frecuencia | Soluciones |
|---|---|
| 3,4 (actual) | 35 (+1 a mano = 36) |
| 3,6 | 26 |
| 3,8 | 21 |
| 4,0 | 19 |
| 4,2 | 15 |

**Alternativas:**

| | Opción | A favor | En contra |
|---|---|---|---|
| A | Subir el umbral a 3,6-3,8 (quedan 21-26) | Una línea en `config.json`; palabras más conocidas | Se pierden palabras correctas pero menos comunes (pileta, paleta, pleito) |
| B | Elegir paneles con 20-30 soluciones como regla | El validador ya lo puede exigir | Restringe qué letras se pueden usar |
| C | Subir el tiempo a 90 s | Mantiene listas más ricas | Cambia un parámetro aprobado del brief; es tu decisión |
| D | Dejar 36 y puntuar por proporción (por ejemplo, el 50 % ya vale mucho) | No pierde palabras | El "12 de 36" sigue viéndose mal; se decide con las fórmulas de E2 |

**Recomendación:** A con 3,6, más B (aviso por encima de 30, error por encima de 40, como ya está). El tiempo lo medimos en E4 antes de tocar C.

### Aviso 2: "279 palabras válidas del diccionario no están en la lista"

**Qué significa:** hay 279 palabras que se pueden formar con el panel y existen en RLA-ES, pero no están en la lista competitiva. El aviso no dice que estén mal: dice que hay que definir qué responde el juego si alguien escribe una. Hoy esa regla no existe.

**Cómo se componen** (dato de esta corrida): 272 nunca se incluyeron y 7 son las excluidas a propósito. El mensaje cuenta las dos cosas juntas, cosa que hay que corregir (§4, punto 20). Por frecuencia, las 272 se reparten así:
- 26 son relativamente comunes (3,0 a 3,4): pepa, papeleo, pela, apatía, peleo, papal, pilla, pita, papeleta, opta, apela, paella, tape, pope, tapete…
- 66 son poco comunes (2 a 3).
- 54 son raras (1 a 2).
- 126 son muy raras o formas con pronombres pegados (menos de 1): tapíala, tapíalo, topeto, tépalo…

**Alternativas:**

| | Opción | Qué ve el jugador | A favor | En contra |
|---|---|---|---|---|
| A | Válida pero fuera de lista: 0 puntos, sin penalidad | "Existe, pero no está en la lista de hoy" | Justo y transparente; respeta "limitar vocabulario raro" del brief | Puede frustrar a quien sabe palabras raras |
| B | Puntos reducidos sin contar en el progreso | "+10 bonus" | Premia vocabulario | Contradice el brief (premia lo raro); complica la comparación en el ranking |
| C | Aceptar todo el diccionario | Total 315 | Nunca rechaza una palabra real | Las formas raras pasan a ser lo que separa a los mejores (o a quien use un solver) |
| D | Rechazar como "no válida" | "No es válida" | Simple | Es falso: la palabra existe. Destruye la confianza |

**Recomendación:** A. Además, propongo bajar el aviso a "informativo" y revisar a mano solo las 26 comunes de cada panel: varias, como papeleo, papeleta, paella o apatía, deberían entrar en la lista.

## 4. Reglas editoriales que todavía no tienen prueba automática

### No automatizables (dependen de una persona)
1. **Inequivocidad semántica de Conexiones.** El validador solo exige declarar señuelos.
2. **Originalidad de las definiciones** (que no estén copiadas).
3. **Dificultad real acorde a la declarada.** Solo se controla que no baje en el orden.
4. **Doble sentido ofensivo regional** más allá de la lista de bloqueo, que hoy tiene 5 palabras.

### Automatizables y no implementadas (bajo mi responsabilidad)
5. **No repetir la palabra oculta en 365 días.** El parámetro existe en `config.json`, pero el validador no lo usa. En el documento del sistema editorial dije que "se activa cuando haya más de un día cargado": en realidad no está programado.
6. **Colchón mínimo de 14 días programados.** Mismo caso: el parámetro existe y no se usa.
7. **Ids únicos** entre archivos.
8. **Fecha programada válida** (formato, futura) y coincidente con el nombre de la carpeta.
9. **Paso automático a "usado"** después de la fecha.
10. **Checklist de revisión completo.** Hoy `checklist` es opcional y no se verifica.
11. **Validación de tipos en tiempo de ejecución.** `types.ts` documenta el formato, pero no se aplica al leer el JSON (por ejemplo, valores de `motivo` o `nivel`).
12. **Ortografía de lo que se muestra.** No se compara la forma con tilde contra el diccionario (en Conexiones, opciones del Contrarreloj y `mostrar`).
13. **Lista de bloqueo aplicada al Contrarreloj.** Respuestas y opciones no se revisan.
14. **Rotación de minijuegos en el Contrarreloj** (que aparezcan los 4 tipos).
15. **Palabras de Conexiones que existan** y entren en una ficha (largo máximo de pantalla).
16. **Regionalismos.** El diccionario no tiene marcas regionales: el paquete de Ubuntu trae `es_AR` como alias del genérico.
17. **El generador del diccionario (`build.py`) no tiene pruebas:** no se verifica que descarte nombres propios, siglas y caracteres raros.
18. **Formas con pronombres pegados** ("llámame"): falta tu decisión, después se automatiza.

### Defectos de las propias pruebas
19. **La prueba 23 recorre la carpeta y no lo versionado.** Falla con archivos locales que no están en git, y dejaría pasar un archivo grande si se llamara de otra forma. Corrección: usar `git ls-files`.
20. **El aviso 2 suma las excluidas a propósito** (279 = 272 + 7). Corrección: contarlas aparte.
21. **Las unitarias dependen de la configuración real.** Corrección: una configuración fija en `fixtures/`.

## 5. Qué propongo antes de aprobar E0/E1

1. Corregir los puntos 5, 6, 7, 8, 19, 20 y 21, con sus pruebas. No requieren decisiones tuyas.
2. Que decidas los avisos del Constructor (recomiendo A y A) y las formas con pronombres pegados.
3. Dejar los puntos 9 a 17 para E2/E3, cuando se definan el formato final y la interfaz.

Nada de esto es E2. Si me autorizás el punto 1, lo hago como una corrección de E1.
