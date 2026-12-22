# E3.3 Conexiones: propuesta técnica previa a la implementación

**Fecha:** 2026-12-22 · **Base:** `main` en `3b61340` · **Documentos:** `docs/e2-diseno-motor.md` (E2 v0.6), `docs/e2-enmiendas-e3.1.md`, `docs/e2-enmiendas-e3.2.md` y E1 (`docs/contenido/sistema-editorial.md`, `content/schema/types.ts`, `tools/content/validator.ts`) · **Estado:** propuesta. No hay código ni commits. La implementación necesita tu autorización explícita.

Marcas de confianza: (seguro) quiere decir verificado en el repo o en E2; (probable) es mi lectura; (adivinando) es una estimación.

---

## 1. Resumen ejecutivo

1. **El motor no puede impedir que exista un segundo grupo semánticamente razonable, y conviene decirlo de entrada** (seguro).
   - El motor no sabe qué significan las palabras: solo acepta como resuelto un conjunto de 4 que sea **exactamente** uno de los 4 grupos declarados.
   - Por eso, un grupo alternativo nunca puntúa: el motor lo cuenta como error. Que no haya una alternativa *razonable* es una garantía **editorial**: el ítem *inequívoco* del checklist humano y los señuelos declarados.
   - Lo que sí propongo endurecer es la verificación mecánica de los señuelos en E1, con tu OK (DC-6).
2. **Conexiones entra en el núcleo sin cambiarlo** (seguro).
   - Usa el mismo contrato `ReglasDisciplina` que Palabra oculta.
   - No necesita léxico ni `verificarEntorno`.
   - Hay que agregar una regla a NU-11.
3. **Hay cuatro contradicciones o huecos entre E2 y E1** que hay que decidir antes de programar (§8):
   - **Nombres de categoría.** E2 dice que se revela la categoría al resolver, pero esa categoría no puede estar en la definición del motor: la huella la excluye y el esquema 1 rechaza campos extra.
   - **El formato editorial no tiene `id` ni `ordenGrilla`.**
   - **CX-15** prueba algo que el motor no ve.
   - **P-5** dice "en competitivo", lo que deja abierta la práctica.
4. **Decisiones pendientes: 8** (§9). Las que cambian el diseño son DC-1 (categorías), DC-2 (identificadores), DC-5 (práctica) y DC-6 (señuelos en E1). Las demás son nombres de códigos y tienen una recomendación por defecto.
5. **Qué no incluye:** la puntuación (P-17 sigue en el simulador), la jornada, los rankings, el backend, el adaptador editorial (E3.8) y las otras disciplinas.

---

## 2. Diagnóstico de la arquitectura actual

| Pieza | Estado | Qué significa para Conexiones |
|---|---|---|
| Núcleo (`crearNucleo`, ciclo de vida, `sincronizar`, `aplicar`, `vista`, `reconstruir`) | Completo y genérico (E3.1). Las verificaciones específicas son `evaluar` (replay), `finaliza` (`CIERRE_FALTANTE`, `MOTIVO_FIN_INCORRECTO`) y la verificación de entorno opcional (B-4) | Se reutiliza sin cambios |
| `ReglasDisciplina` | `verificarContenido`, `estadoInicial`, `evaluar`, `proyectar`; `verificarEntorno` opcional | Conexiones implementa los cuatro primeros. No necesita entorno |
| `contenido/huella`, esquema 1 de Conexiones | Ya existe (seguro): `palabras {id, texto}` ordenadas por `id`, `grupos {nivel, ids}` ordenados por nivel y luego por `ids[0]`, y `ordenGrilla` en el orden dado. `verificarConexiones` exige que cada `id` esté en exactamente un grupo y que `ordenGrilla` tenga exactamente esos `id` | No exige 16 palabras, 4 grupos de 4, niveles 1 a 4 ni textos distintos tras normalizar: eso es CX-11 y lo verifica la disciplina (E2 §1.2) |
| `crearPartida` | Llama a `verificarContenido` **antes** de la huella | La disciplina debe tolerar entradas mal formadas sin romperse |
| Palabra oculta | Las disciplinas no pueden importarse entre sí (NU-11) | **No se reutiliza su código.** El estilo es el mismo (códigos, validación, reglas y vista), pero la mecánica es otra: toques por `id` y no texto escrito, selección acumulada y vidas en lugar de intentos. Algunas utilidades chicas (validar la forma de la acción) se duplican; son pocas líneas |
| `texto/normalizar` | Disponible | Solo se usa para verificar que no haya dos textos iguales tras normalizar. El jugador no escribe |
| E1: formato editorial | `grupos [{categoria, palabras: [texto], nivel 1-4}]` y `senuelos_declarados [{palabra, podria_parecer, por_que_no}]` | **No tiene `id` ni `ordenGrilla`** (§8, C-2) |
| E1: validador | Exige 4 grupos de 4, sin repetidas tras normalizar, niveles 1 a 4 y sin palabras bloqueadas. Si no hay señuelos, **solo avisa** | No verifica que la palabra de un señuelo esté en el tablero ni que tenga justificación (§8, C-3) |
| E1: decisión 4 (señuelos) | Figura como **pendiente** en `sistema-editorial.md` §7 desde el 2026-12-21 | Tu pedido de hoy parece confirmarla (§8, C-3). Lo dejo como DC-6 para que conste |

---

## 3. Alcance funcional

### 3.1. Ya determinado por E2 o E1 (sin decisión)

| Tema | Regla | Fuente |
|---|---|---|
| Acción | `tocar(palabraId)`. Si la palabra no estaba seleccionada, la selecciona; si estaba, la desmarca | §2.2 |
| Confirmación | Al llegar a 4 seleccionadas, se confirma en la misma acción. No hay botón de confirmar | §2.2, A |
| Rechazos | `PALABRA_INVALIDA` (el `id` no existe), `YA_RESUELTA` (la palabra pertenece a un grupo resuelto) y `GRUPO_REPETIDO` (el conjunto es idéntico a uno ya fallado). Con `GRUPO_REPETIDO`, la 4.ª selección no se aplica, quedan 3 marcadas y no se pierde vida | §2.2, §1.5, P-3 |
| Acierto | Las 4 seleccionadas son exactamente un grupo declarado. El grupo se resuelve, sus palabras salen de la grilla y la selección queda vacía | §2.2 |
| Error | Se desmarcan todas y se suma un error | §2.2 |
| Vidas | `erroresPermitidos = 4`. La partida termina al **5.º** error, con motivo `sin-vidas`, no puntuable | P-4 |
| Fin completo | 4 grupos resueltos. Motivo `completa`, puntuable | §2.2, §1.5 |
| Último grupo | No se resuelve solo: hay que tocarlo | P-7 |
| Orden de resolución | Libre. El nivel no obliga a resolver en ningún orden | §2.2, CX-1 |
| Tiempo | 90 s. El vencimiento lo materializa el núcleo | §2.2 |
| Grilla | Orden fijo, el de `ordenGrilla`, igual para todos. No hay botón para mezclar | P-6 |
| Sin revelar | Al terminar sin completar no se revelan los grupos sin resolver | P-5 |
| Afuera | La pista "te falta una" | §2.2 |
| Parámetros oficiales | `duracionMs` 90.000 y `erroresPermitidos` 4, en `diaria` y `practica` | §1.4 |
| Clasificación | Seleccionar o desmarcar (con 1 a 3 marcadas al terminar), y los errores 1.º a 4.º: aceptada sin puntos. Grupo resuelto cuando quedan otros: aceptada **con** puntos. Último grupo: finalizadora `completa`. 5.º error: finalizadora `sin-vidas` | §1.5 |
| Contenido válido | 16 palabras, 4 grupos de 4, niveles 1, 2, 3 y 4 sin repetir, sin dos textos iguales tras normalizar | CX-11, §2.2, E1 |

### 3.2. Representación (diseño, no código)

**Definición** (`contenido`, exactamente el esquema 1):

```
{ palabras: [{ id, texto }] ×16, grupos: [{ nivel, ids: [4 ids] }] ×4, ordenGrilla: [16 ids] }
```

- **`texto`:** lo que se muestra, en NFC, sin espacios en los bordes y no vacío. Las mayúsculas y las tildes van como en el editorial (`VIOLÍN`).
- **`id`:** opaco. No debe revelar el grupo (DC-2).
- **Categorías y señuelos:** no están en la definición del motor (§8, C-1).

**Acción:**

```
{ secuencia, palabraId: "<id>" }
```

En el evento se guarda `{ palabraId }`.

**Estado de la disciplina** (derivado, nunca fuente de verdad):

| Campo | Contenido |
|---|---|
| `palabras`, `grupos`, `ordenGrilla` | Copia del contenido |
| `seleccion` | `id` marcados, en orden de toque (0 a 3) |
| `resueltos` | Lista de `{ nivel, ids }` en el orden en que se resolvieron |
| `fallidos` | Lista de conjuntos de 4 `id`, ordenados con `compararCadenas` para poder comparar conjuntos |
| `errores` | Entero |
| `erroresPermitidos` | Viene de `parametros.erroresPermitidos` |

**Evaluación de un toque**, en este orden:
1. Acción mal formada: `ACCION_INVALIDA` (DC-3).
2. `id` desconocido: `PALABRA_INVALIDA`.
3. La palabra está en un grupo resuelto: `YA_RESUELTA`.
4. La palabra ya está seleccionada: se desmarca. Código `DESMARCADA` (DC-4).
5. Hay menos de 3 seleccionadas: se marca. Código `SELECCIONADA`.
6. Es la 4.ª selección. Se arma el conjunto y se ordena:
   - Si es igual a uno de `fallidos`: `GRUPO_REPETIDO`. Se rechaza y el estado no cambia.
   - Si es igual a un grupo no resuelto: `GRUPO_RESUELTO`, puntuable. Si es el 4.º grupo, `finaliza: "completa"`.
   - Si no: `GRUPO_INCORRECTO`. Se suma un error, se guarda en `fallidos` y se vacía la selección. Si `errores > erroresPermitidos`, `finaliza: "sin-vidas"`, no puntuable.

La regla es determinista. No lee el reloj, el contexto ni el texto de las palabras.

### 3.3. Señuelos y grupos alternativos

| Capa | Qué garantiza | Quién |
|---|---|---|
| Motor | Solo los 4 grupos declarados resuelven. Cualquier otro conjunto de 4, por razonable que parezca, es `GRUPO_INCORRECTO` y cuesta una vida. Un `id` en dos grupos o dos textos iguales tras normalizar dan `ERROR_CONTENIDO` | E3.3 (seguro) |
| Validador E1 | Estructura. Si no hay señuelos, avisa | Ya existe |
| Validador E1, propuesto | El señuelo nombra una palabra del tablero, con `podria_parecer` y `por_que_no` no vacíos. Si es error o aviso, lo decidís vos (DC-6) | **Requiere tu OK** (modifica E1) |
| Persona | No hay un grupo alternativo completo con cuatro palabras del tablero (checklist *inequívoco*). La interpretación de E1 dice que un señuelo vale solo si el grupo que sugiere no se puede completar con cuatro palabras del tablero | Revisión humana |

**Lo que no se puede hacer mecánicamente:** probar que no hay una agrupación alternativa *razonable* (seguro). Haría falta conocer el significado de las palabras. Los señuelos no entran en la definición del motor ni en la huella (E2 §1.8: quedan afuera las notas y las explicaciones).

### 3.4. Vista

| Campo | Pública | Completa |
|---|---|---|
| `grilla` | Palabras sin resolver en el orden de `ordenGrilla`, cada una con `{ id, texto, seleccionada }` | Igual |
| `resueltos` | `{ nivel, palabras: [{ id, texto }] }` en el orden de resolución. Sin el nombre de la categoría (DC-1) | Igual |
| `errores`, `erroresRestantes` | Sí | Sí |
| `seleccion` | Los `id` marcados | Sí |
| `pendientes` | **Nunca** | Los grupos sin resolver: `{ nivel, ids }` |

**Nunca se filtra, en ningún momento (en curso, `sin-vidas`, tiempo, cierre pendiente):**
- a qué grupo pertenece una palabra sin resolver;
- el `nivel` de un grupo sin resolver;
- cuántas palabras de la selección actual pertenecen al mismo grupo (eso sería la pista "te falta una");
- el nombre de cualquier categoría. Ese nombre no está en el motor.

La prueba recorre el JSON completo de la vista pública (§6, CX-20). Mismo criterio de igualdad que en PO-2.

**Límite del prototipo (R-4):** la definición completa está en el navegador. La vista pública oculta solo en pantalla.

---

## 4. Integración con E3.1 y E3.2

| Pieza | Uso | ¿Cambia? |
|---|---|---|
| `crearNucleo([crearConexiones()])` | Sin léxico. Sin puntuación, así que `puntosAsegurados` es `null` | No |
| `crearPartida` | `verificarContenido` (CX-11 más textos únicos) y después la huella con el descriptor existente | No |
| `aplicar` | Cada toque aceptado es un evento. El resultado de una 4.ª selección que resuelve el último grupo, o que es el 5.º error, va seguido de su fin, con el mismo `en` | No |
| `reconstruir` | Replay con `evaluar`. "Un grupo resuelto que no es un grupo" o un código cambiado dan `EVENTO_NO_VALIDO`. `CIERRE_FALTANTE` y `MOTIVO_FIN_INCORRECTO` salen de `finaliza` | No |
| Huella | Esquema 1 ya implementado. CX-15 se ajusta (§8, C-4) | No |
| `verificarEntorno` | No se usa | — |
| Puntuación futura | Los hechos quedan en los eventos: momento, `GRUPO_RESUELTO` y `GRUPO_INCORRECTO`. El nivel de cada grupo resuelto queda en el estado reconstruido. `metricas` (E3.6a) lo lee sin tocar la disciplina (R-7). P-17 (la fórmula) sigue abierta | — |

**Cantidad de eventos:** con un toque por evento, una partida completa sin errores tiene 16 acciones; con 4 errores, hasta 32, más inicio y fin. Es razonable y coincide con el riesgo 6 de E2 (probable).

---

## 5. Archivos previstos

**Nuevos:**

| Archivo | Responsabilidad |
|---|---|
| `packages/engine/src/disciplinas/conexiones/index.ts` | Exporta `crearConexiones()`, los códigos y los tipos |
| `.../conexiones/codigos.ts` | Rechazos, hechos y motivos |
| `.../conexiones/validacion.ts` | Forma de la acción y `verificarContenido` |
| `.../conexiones/reglas.ts` | `ReglasDisciplina`: parámetros oficiales, `estadoInicial`, `evaluar` |
| `.../conexiones/vista.ts` | `proyectar` (§3.4) |
| `packages/engine/test/ayuda-cx.ts` | Definiciones de prueba **inventadas**, partidas y toques. Incluye un tablero con un señuelo que sugiere un grupo alternativo, para CX-24 |
| `packages/engine/test/conexiones.test.ts` | CX-1 a CX-24 |
| `docs/e2-enmiendas-e3.3.md` | Enmiendas aprobadas (§8). E2 y las enmiendas anteriores no se tocan |
| `docs/revision/informe-e3.3.md` | Informe de la entrega |

**Modificados:**
- `packages/engine/test/dependencias.test.ts`: agregar `"disciplinas/conexiones": ["nucleo", "texto", "contenido/huella"]`. Es obligatorio, porque NU-11 falla con cualquier módulo no previsto. Conexiones no usa `lexico`.

**Solo con DC-6:**
- `tools/content/validator.ts`: verificación de señuelos.
- `tools/content/validator.test.ts`: **pruebas nuevas**. Las 51 existentes no cambian.
- `docs/contenido/sistema-editorial.md`: dejar registrada la decisión 4.
- Va en un commit separado de E1.

**No se tocan:** el núcleo, `lexico`, `contenido/huella`, Palabra oculta, `package.json`, el README, `data/` y `content/`.

**Dependencias.**
- Permitidas: `nucleo` (tipos, `CONTEXTOS`), `texto` (`normalizar`) y `contenido/huella` (`ESQUEMA_1`, `compararCadenas`). En las pruebas, además, `node:test` y `node:assert`.
- Prohibidas: importar otras disciplinas, `lexico`, `puntuacion`, `metricas`, `jornada`, `contenido/adaptador`, `node:*`, reloj, azar o `Intl`, y paquetes nuevos. NU-11 lo verifica.

---

## 6. Pruebas CX

Usan contenido de prueba inventado, `ahora` fijo y el generador con semilla `azar`.

| Id | Qué verifica |
|---|---|
| CX-1 | Resolver los 4 grupos en distintos órdenes (1-2-3-4, 4-3-2-1 y uno mezclado). El último es finalizadora `completa`, puntuable, con su fin consecutivo y del mismo `en` |
| CX-2 | Error: se desmarcan todas, `errores` sube en 1 y `erroresRestantes` baja en 1 |
| CX-3 | Después del 4.º error la partida sigue. El 5.º la termina con `sin-vidas`, no puntuable (P-4) |
| CX-4 | Desmarcar antes de la 4.ª. Tocar la misma palabra 4 veces nunca confirma. Marcar 3, desmarcar 1 y marcar otra |
| CX-5 | `YA_RESUELTA`, sin cambios en la partida |
| CX-6 | `GRUPO_REPETIDO` (P-3), en cuatro variantes: el mismo conjunto tocado en otro orden; después de resolver otros grupos; sin sumar error; quedan 3 marcadas y la partida no cambia |
| CX-7 | 4.ª selección en `venceEn − 1` (se aplica) y en `venceEn` (`TIEMPO_AGOTADO` y un solo cierre) |
| CX-8 | Doble toque con la misma `secuencia`: se aplica uno y el otro da `SECUENCIA_INVALIDA` |
| CX-9 | Al terminar sin completar (`sin-vidas` y tiempo), la vista pública no revela grupos pendientes (P-5) |
| CX-10 | La grilla sigue `ordenGrilla`: igual para dos partidas con la misma definición y distinta si cambia `ordenGrilla`. Las palabras resueltas salen y el resto conserva el orden |
| CX-11 | `ERROR_CONTENIDO` con 15 palabras, 17 palabras, 3 o 5 grupos, un grupo de 3, niveles repetidos o fuera de 1 a 4, un `id` en dos grupos, textos iguales tras normalizar (`UNO` / `Úno`), texto vacío y `ordenGrilla` incompleto |
| CX-12 | El último grupo no se resuelve solo (P-7): con 4 palabras restantes, la partida sigue en curso hasta el 4.º toque |
| CX-13 | Clasificación: cada caso de la fila de Conexiones de §1.5 da el tipo y el código indicados |
| CX-14 | Replay y coherencia específica (detalle abajo de la tabla) |
| CX-15 | Huella: cambiar una palabra de grupo, un nivel, un texto o `ordenGrilla` cambia la huella. Los `ids` de un grupo en otro orden, o los grupos en otro orden, dan la misma. Un campo fuera del esquema (por ejemplo, `categoria`) da `ERROR_CONTENIDO` (C-4) |
| CX-16 | Propiedades: 500 partidas con semilla (detalle abajo de la tabla) |
| CX-17 | Acción mal formada (sin `palabraId`, número, campos extra, `null`): `ACCION_INVALIDA` sin cambios (DC-3) |
| CX-18 | Secuencias inválidas: antes de iniciar, después de terminar y con un reloj que retrocede |
| CX-19 | `practica` frente a `diaria`: misma mecánica y otra huella. Visibilidad según DC-5 |
| CX-20 | **Sin filtraciones** en la vista pública: ningún `nivel` ni `id` de grupo pendiente fuera de la grilla, ni la clave `pendientes`. La vista completa sí trae los grupos pendientes |
| CX-21 | Textos con tildes y mayúsculas se muestran tal como vienen en NFC. Un texto en NFD se acepta y se normaliza a NFC en la huella, con la misma huella que en NFC |
| CX-22 | El tablero no revela cuántas palabras de la selección comparten grupo: con 3 marcadas, la vista es igual tanto si las 3 son del mismo grupo como si no |
| CX-23 | Errores y fallidos se conservan al resolver grupos. Un fallido que contiene palabras de un grupo resuelto ya no se puede volver a formar: da `YA_RESUELTA` antes de llegar a `GRUPO_REPETIDO` |
| CX-24 | **Señuelo:** en un tablero inventado con cuatro palabras que "parecen" un grupo (por ejemplo, cuatro metales cuando solo hay dos), seleccionar esa alternativa da `GRUPO_INCORRECTO`. Solo los grupos declarados resuelven |

**CX-14, replay.**
- Reconstruir partidas `completa`, `sin-vidas`, por tiempo y en curso da el mismo estado y la misma vista. Las partidas se serializan a JSON antes.
- Un `GRUPO_RESUELTO` registrado sobre un conjunto que no es grupo da `EVENTO_NO_VALIDO`.
- Un toque a una palabra resuelta, insertado a mano, da `EVENTO_NO_VALIDO`.
- `sin-vidas` después de 4 errores da `MOTIVO_FIN_INCORRECTO`.
- Si falta el fin después del 5.º error o del último grupo, da `CIERRE_FALTANTE`.
- `erroresPermitidos` 3 o 5 da `CONTEXTO_INCOHERENTE`.
- Una caché alterada da `CACHE_DISTINTA`.

**CX-16, propiedades.** Toques al azar, incluidos inválidos, repetidos, resueltos y toques fuera de tiempo. Se comprueba:
- el replay da lo mismo que `aplicar`;
- los rechazos no cambian la partida;
- V-1, V-2 y V-5;
- los errores nunca bajan;
- la selección tiene siempre entre 0 y 3 palabras;
- los resueltos son siempre grupos declarados;
- la vista pública cumple CX-20 en cada paso;
- la muestra cubre `completa`, `sin-vidas`, tiempo y partidas en curso, con un mínimo de cada una.

**Cantidad estimada:** 24 funciones `test()` nuevas (adivinando: ±3).

---

## 7. Criterios de aceptación

1. CX-1 a CX-24 en verde.
2. Las 103 pruebas actuales conservan su estado, comparadas una por una por nombre:
   - E1: 51 (49 / 2 / 0 sin diccionario);
   - `build.py`: 3;
   - E3.1: 27;
   - E3.2: 22.
3. NU-11 pasa con la regla nueva y nada más.
4. Ninguna dependencia nueva y `package.json` sin cambios.
5. `tsc` 5.7 en modo estricto sobre `packages/engine/src` sin errores.
6. Determinismo: CX-14 y CX-16 pasan en Linux y en Windows.
7. La vista pública no filtra pertenencia, niveles pendientes ni la pista "te falta una" (CX-9, CX-20, CX-22).
8. Solo se modifican los archivos de §5.
9. CI en verde en ubuntu-latest y windows-latest.
10. Los commits van separados: enmiendas, implementación y, si aprobás DC-6, E1. Cada uno con su informe. Me detengo al terminar.

**Comandos:**

```
npm test
node --experimental-strip-types --no-warnings --test packages/engine/test/conexiones.test.ts
```

**Resultado esperado** (N son las pruebas nuevas, unas 24, más las de E1 si aprobás DC-6):

| Entorno | Aprobadas / omitidas / fallidas |
|---|---|
| CI Linux y Windows, sin diccionario y con Python | (101 + N) / 2 / 0 |
| Tu Windows con Python | (101 + N) / 2 / 0 |
| Tu Windows sin Python | (98 + N) / 5 / 0 |
| Local con diccionario | (103 + N) / 0 / 0 |

---

## 8. Contradicciones y huecos detectados

| # | Dónde | Problema | Propuesta |
|---|---|---|---|
| **C-1** | E2 §2.2 ("se revela la categoría") contra §1.8 (la categoría queda fuera de la huella) y el esquema 1 (que rechaza campos extra) | El nombre de la categoría no puede estar en la definición del motor (seguro: `canonizar` da "campo no previsto"). Por lo tanto, el motor no puede proyectarlo | **DC-1** |
| **C-2** | E2 §1.8 y P-6 contra E1 | El formato editorial no tiene `id` ni `ordenGrilla` (seguro). Tampoco está definido cómo se deriva "de una semilla del día". Si los `id` codifican el grupo (por ejemplo, `g2-3`), la grilla filtra la respuesta | **DC-2** (`id`) y DC-7 (cuándo se define `ordenGrilla`). El adaptador es E3.8 |
| **C-3** | E1 §7, decisión 4 | La interpretación de los señuelos sigue figurando como **pendiente**. El validador no comprueba que el señuelo nombre una palabra del tablero ni que tenga justificación. Si faltan señuelos, solo avisa | **DC-6** |
| **C-4** | E2 §5.3, CX-15 ("cambiar el nombre de una categoría no cambia la huella") | La categoría nunca llega al motor. Es el mismo caso que PO-15 y B-2 | Enmienda: CX-15 según §6. La comprobación del nombre pasa a IN-2 (E3.8) |
| C-5 | E2 §1.5, fila de Conexiones | Faltan nombres para los códigos de seleccionar, desmarcar y resolver, y un rechazo para la acción mal formada | DC-3 y DC-4 |
| C-6 | E2 §2.2, P-5 ("en competitivo") | Deja abierta una visibilidad distinta en práctica. En Palabra oculta decidiste la misma (DP-6) | **DC-5** |

Ninguna contradice los contratos del núcleo (seguro: todo se resuelve dentro de la disciplina, el adaptador o E1).

---

## 9. Decisiones que necesito antes de implementar

| # | Pregunta | Opciones | Recomiendo | Por qué |
|---|---|---|---|---|
| **DC-1** | ¿Cómo llega el nombre de la categoría a la pantalla al resolver un grupo? | (a) La vista da el `nivel` del grupo resuelto, y la fachada o la interfaz le agregan el nombre desde el contenido editorial. (b) Agregar a `Definicion` un campo `presentacion` fuera de la huella. Cambia `tipos.ts`, `crearPartida` y `estadoInicial`, y necesita una enmienda | **(a)** | Sin cambios en el núcleo y sin textos en el motor (R-5). Los niveles son únicos (1 a 4), así que el nivel identifica la categoría. Con backend, el servidor agrega solo los nombres de los grupos resueltos |
| **DC-2** | ¿Qué `id` tiene cada palabra? | (a) La forma normalizada del texto, única por regla de E1. (b) Otro `id` opaco que genera el adaptador | **(a)**, definido en la enmienda e implementado en E3.8. El motor no lo impone y solo exige que sea único y no vacío | No revela el grupo, es estable si se corrige una tilde del texto mostrado y es legible en las pruebas. Riesgo: si el adaptador usara `g1-…`, filtraría. Queda prohibido por escrito |
| **DC-3** | Acción mal formada | `ACCION_INVALIDA` o `PALABRA_INVALIDA` | **`ACCION_INVALIDA`** | Coherente con Palabra oculta (B-5). `PALABRA_INVALIDA` queda para un `id` que no existe |
| **DC-4** | Nombres de los hechos | `SELECCIONADA`, `DESMARCADA`, `GRUPO_RESUELTO`, `GRUPO_INCORRECTO`. Motivos: `completa` y `sin-vidas` | **Esos** | E2 solo nombra `GRUPO_INCORRECTO` |
| **DC-5** | En práctica, ¿se revelan los grupos pendientes al terminar? | Igual que la diaria (no) o revelar | **Igual (no)** | Coherente con DP-6. Se puede abrir después con una versión de reglas |
| **DC-6** | Señuelos en E1 | (i) Confirmar la decisión 4 tal como está escrita. (ii) Agregar al validador: error si la palabra de un señuelo no está en el tablero o si `podria_parecer` o `por_que_no` están vacíos. (iii) Que la falta de señuelos sea error en vez de aviso | **(i) y (ii)**, y **(iii) no** | (ii) solo atrapa errores de carga, sin bloquear tableros legítimos. (iii) cambia una regla aprobada de E1, y un tablero sin señuelos no es inválido, solo más fácil. Si aprobás (ii), va en un commit separado de E1, con pruebas nuevas y sin tocar las 51 existentes |
| DC-7 | `ordenGrilla`: ¿cómo se genera? | Definirlo ahora, en la enmienda, o en E3.8 con el adaptador | **E3.8** | El motor solo lo usa. CX-10 no depende de cómo se generó. Lo dejo anotado como pendiente de E3.8 |
| DC-8 | Desmarcar después de un error | Las palabras ya quedaron desmarcadas por la regla, así que no hay decisión. Lo menciono solo para que conste que no hay "selección recordada" | — | — |

---

## 10. Riesgos y dependencias

| # | Riesgo | Mitigación |
|---|---|---|
| 1 | Pensar que el motor garantiza que no hay ambigüedad | §3.3: el motor garantiza que solo resuelven los grupos declarados. La ambigüedad la descarta la persona |
| 2 | `id` que revelan el grupo | DC-2 y una prueba en IN-2 (E3.8) |
| 3 | Un `ordenGrilla` que agrupa las palabras por grupo (por ejemplo, el orden editorial) | E3.8 define la generación con semilla (DC-7). El motor no puede detectarlo |
| 4 | Filtraciones por la forma de la vista (cuántas marcadas son del mismo grupo) | CX-22 |
| 5 | La interfaz mostrando nombres de categorías pendientes | Con DC-1 (a), el motor nunca los tiene. Es responsabilidad de la interfaz (E4) y del servidor (E6) |
| 6 | Que la disciplina quede acoplada a la puntuación | Solo registra hechos. NU-11 |

**Dependencias:**
- E3.2 aprobada (seguro).
- Tus respuestas a DC-1, DC-2, DC-5 y DC-6. DC-3, DC-4 y DC-7 tienen un valor por defecto.
- No hacen falta servicios, paquetes ni datos externos.

---

## 11. Estado de Git

- **Antes de crear este documento:** `main` en `3b61340`, igual a `origin/main`, con el árbol limpio.
- **Después:** el único cambio es este archivo nuevo, sin commitear. No se modificó código ni ningún documento aprobado, y no se crearon commits.
