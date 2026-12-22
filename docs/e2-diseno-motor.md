# E2: diseño técnico del motor de las cuatro disciplinas

**Versión:** 0.6 · **Fecha:** 2026-12-21 · **Estado:** versión revisada para aprobación final. No autoriza implementación.
**Base:** brief maestro, decisiones D1-D12 (`docs/decisiones.md`), sistema editorial E1 (commit 278b1e0), revisiones de Mariano a la v0.1 a v0.5 (2026-12-21 y 2026-12-22).

Marcas: (seguro) / (probable) / (adivinando), solo donde importan para decidir.
Códigos: **A-n** = aprobado · **P-n** = decisión de producto · **R-n** = recomendación técnica.

---

## Registro de cambios v0.5 → v0.6

Solo los dos ajustes pedidos. No cambia el alcance, no se agregan funcionalidades ni dependencias, y E2 y E3.1 siguen separadas. El detalle línea por línea está en `e2-cambios-v0.5-a-v0.6.md`.

| # | Pedido en la revisión | Qué cambió | Dónde |
|---|---|---|---|
| 1 | V-3 definía la idempotencia de forma demasiado amplia | V-3 tiene ahora tres tramos: antes del vencimiento no modifica nada; al vencer agrega exactamente un cierre; con la partida ya terminada, ninguna llamada posterior agrega eventos ni la modifica | §1.4 (V-3) |
| 2 | NU-19 debe probar exactamente ese comportamiento | NU-19 reescrita en cuatro partes (a, b, c, d), incluida una llamada antes del vencimiento seguida de otra después, que sí debe agregar el cierre | §5.1 |
| 3 | `contexto` entra en el esquema 1 | Nuevo campo `contexto` (cadena) en la entrada de la huella. La huella se calcula con el `contexto` de la cabecera | §1.3, §1.4 (verificaciones), §1.8 |
| 4 | Vector de referencia actualizado | Texto canónico con `"contexto":"diaria"`: **271 bytes**, huella **`293a79650a703ab0`**. Variante `practica`: 273 bytes, `f22bb57b2cb83da9` | §1.8 |
| 5 | NU-15, NU-16 y NU-23 | NU-15 usa el vector nuevo y exige que cambiar el contexto cambie la huella. NU-16 y NU-23: cambiar el contexto con los mismos parámetros da `CONTENIDO_DISTINTO`. Quedan separadas dos verificaciones: **validez del contexto** (`CONTEXTO_INCOHERENTE`) y **correspondencia con el contexto original** (huella, `CONTENIDO_DISTINTO`) | §1.4, §5.1 |

## Registro de cambios v0.4 → v0.5

Solo las correcciones pedidas. No cambia ninguna decisión de producto, no se agregan funcionalidades ni dependencias, y FNV-1a y la serialización de la v0.4 quedan iguales.

| # | Pedido en la revisión | Qué cambió | Dónde |
|---|---|---|---|
| 1 | Separar la operación que materializa el vencimiento de `vista()` | Operación nueva **`sincronizar(partida, ahora)`**: es la **única** que agrega el evento de cierre por tiempo. `vista()` pasa a ser una proyección pura que nunca modifica la partida; si el cierre falta, lo proyecta y avisa con `cierrePendiente`. `aplicar()` llama internamente a la misma `sincronizar` | §1.4 (operaciones y "Vencimiento: quién lo materializa"), §1.5, §4.1, §4.3 |
| 2 | Cómo se obtiene y persiste el cierre, y coherencia entre `aplicar()` y la interfaz | Cinco invariantes (V-1 a V-5) y la regla de persistencia: el motor nunca persiste; quien lo llama guarda toda partida nueva que el motor devuelve. Los momentos en que hay que llamar a `sincronizar` | §1.4, §4.3, §4.5 |
| 3 | Pruebas afectadas por el punto 1 | NU-4 y NU-14 reescritas; NU-19 a NU-21 nuevas; JO-4 precisada | §5.1, §5.7 |
| 4 | La huella queda en `contenido`, incorporado a E3.1, sin adelantar el adaptador editorial | `contenido` se divide en `contenido/huella` (E3.1: serialización canónica, comparación, FNV-1a, esquema 1) y `contenido/adaptador` (E3.8: formato editorial → definición de juego). FNV-1a sale de `nucleo`. Se ajustan las reglas de dependencia | §1.2, §1.3, §1.8, §7 |
| 5 | El replay verifica que la acción finalizadora y su fin sean consecutivos, coherentes y del mismo momento | Filas de §1.4 separadas y ampliadas (`CIERRE_INVALIDO`, `CIERRE_FALTANTE`); NU-22 nueva; las pruebas de replay de cada disciplina lo confirman | §1.4, §5.1 a §5.5 |
| 6 | La reconstrucción comprueba la coherencia del contexto con los parámetros y las versiones de reglas | Verificaciones nuevas (`CONTEXTO_INCOHERENTE`, duración del inicio), orden fijo de las verificaciones; NU-23 nueva | §1.4, §5.1 |
| 7 | Las 51 pruebas de E1 conservan su resultado real, separando aprobadas de omitidas | Criterio de aceptación de E3.1 reescrito con los números por entorno | §7 |

## Registro de cambios v0.3 → v0.4

Lo único que cambia es la serialización canónica de §1.8. No cambian FNV-1a, los campos que entran en la huella (ya aprobados), ni ninguna otra sección. No se agregan dependencias ni alcance.

| # | Pedido en la revisión | Dónde quedó |
|---|---|---|
| 1 | Criterio exacto de comparación de cadenas para ordenar claves y valores | §1.8, "Comparación de cadenas": orden de los bytes UTF-8 de la cadena en NFC, que equivale al orden de puntos de código Unicode. Se excluyen explícitamente el orden por unidades UTF-16 (el `sort()` por defecto de JavaScript) y cualquier orden según idioma |
| 2 | Campo usado para ordenar cada colección sin orden significativo | §1.8, tabla "Colecciones": son 5, cerradas, cada una con su clave de orden. Toda otra lista conserva su orden |
| 3 | Desempate determinista para los grupos de Conexiones | §1.8: primero `nivel`, después el primer `id` del grupo ya ordenado. Como los `id` son únicos en todo el contenido, nunca hay un empate total |
| 4 | Mismos bytes UTF-8 en dos implementaciones | §1.8: nombres exactos de los campos del esquema 1, tipos permitidos, gramática de salida (escape de cadenas, enteros, separadores), unicidad obligatoria y un **vector de referencia** completo: texto canónico, 251 bytes y huella |
| 5 | Huella del léxico: el orden de las formas también era ambiguo | §1.8: misma comparación, sin duplicados, unidas por `\n` y sin salto final |
| 6 | Pruebas afectadas | NU-15 ampliada; NU-18 nueva (vectores de orden y de serialización) |

## Registro de cambios v0.2 → v0.3

| # | Pedido en la revisión | Dónde quedó |
|---|---|---|
| 1 | R-13 aprobada. Precisar la excepción del tiempo: el rechazo en sí no modifica la partida; el cierre por tiempo sí puede, como consecuencia independiente del vencimiento. El intento rechazado nunca se registra | §1.5 ("Rechazos y cierre por tiempo"), §4.2 |
| 2 | NU-13 verifica identidad de la partida en rechazos **sin** cierre por tiempo; NU-14 verifica el rechazo **con** cierre por tiempo | §5.1 |
| 3 | R-14 aprobada con FNV-1a. Resolver cómo llega la huella original a `reconstruir`: ahora la partida tiene una **cabecera** inmutable que guarda la huella original, y `reconstruir` la recibe explícitamente: `reconstruir(definicion, cabecera, eventos)` | §1.4, §4.2 |
| 4 | Especificar la entrada exacta de la huella: campos que afectan reglas o resultados, serialización canónica y determinista, codificación, versión de esquema y de algoritmo; documentar colisiones y que no es antifraude | **§1.8 (nueva)** |
| 5 | Pruebas de la huella: vectores conocidos, determinismo, campos incluidos y excluidos, cabecera faltante o con esquema desconocido | NU-15 a NU-17; PO-15, CX-15, CO-12, CR-11 |
| 6 | §4.5: el orden de las disciplinas es una decisión tomada (Palabra oculta, Conexiones, Constructor, Contrarreloj); parámetro técnico, no decisión probable | §4.5, §6.2 (P-22) |
| 7 | Estados actualizados: R-13 y R-14 aprobadas | §6.3, §8 |

## Registro de cambios v0.1 → v0.2

| # | Pedido en la revisión | Dónde quedó |
|---|---|---|
| 1 | P-4: Conexiones termina al **quinto** error (cuatro permitidos) | §2.2, CX-3, §6.2 |
| 2 | Estado de cada P-n según tu revisión (aprobadas, pendientes del simulador, E4, backend) | §6.2 |
| 3 | P-13 aprobado **solo como principio**: lo asegurado no baja y se acredita de forma progresiva; el mecanismo de velocidad sigue abierto | §3.1, §3.2, §6.2 |
| 4 | P-22: orden de juego obligatorio, secuencia fija de la jornada | §4.5, JO-4, §6.4 |
| 5 | R-1 a R-12 aprobados como orientación, con tres precisiones: el replay **verifica coherencia** (secuencia, tiempos, eventos), no solo reproduce; la vista pública del prototipo **no protege** nada; licencia y atribución documentadas, y la aprobación técnica no es certificación legal | §1.1 (R-2, R-4), §1.4, §1.6, §1.7, §4.4, §6.3 |
| 6 | R-8 confirmado: el Constructor usa el conjunto precalculado de palabras fuera de lista | §1.6, §6.3 |
| 7 | Plan E3 corregido: E3.1 prueba solo el núcleo genérico; el replay de cada disciplina va en su entrega (E3.2 a E3.5) y se vuelve a correr en E3.8; entregas separadas | §5.1, §7 |
| 8 | P-23 agregado: error de contenido descubierto después de publicar la diaria | §6.2, §6.4 |
| 9 | Cuatro tipos de resultado del motor, diferenciados explícitamente | **§1.5 (nueva)**, pruebas NU-13 y NU-14, filas de replay por disciplina |
| 10 | Nuevas recomendaciones derivadas de los puntos 5 y 9: R-13 (los rechazos no son eventos) y R-14 (huella del contenido) | §6.3 |

La v0.1 (`e2-diseno-motor.md`) y las v0.2 a v0.5 (`e2-diseno-motor-v0.N.md`) quedan intactas al lado para comparar.

---

## 0. Antes de leer

1. **Dónde está este documento.** Fuera del repo, en la carpeta del proyecto, como pediste. Cuando lo apruebes, lo subo a `docs/e2-diseno-motor.md` con un commit que solo agregue el documento (no lo hago sin tu autorización).
2. **Nombre de las etapas.** E2 es el diseño; E3 es la implementación, dividida en E3.1 a E3.8.
3. **Qué no está en este documento:** interfaz, backend, rankings, XP, divisiones, desafíos directos y modo libre. El motor queda preparado para recibir esos contextos (R-3), pero no se diseñan sus reglas.

---

## 1. Arquitectura del motor

### 1.1. Principios (R-1 a R-7, aprobados como orientación)

| # | Principio | Por qué |
|---|---|---|
| R-1 | **Funciones puras y deterministas.** El motor no lee el reloj, no accede a la red, no usa archivos ni azar propio. Todo lo que necesita lo recibe como argumento | El mismo código corre en el navegador (prototipo) y en el servidor (autoridad), y se puede probar sin trucos |
| R-2 | **La partida es una lista de eventos, y la lista se verifica.** El estado se calcula aplicando los eventos en orden sobre el contenido. `reconstruir` no se limita a reproducir: comprueba que la secuencia sea continua, que los tiempos sean coherentes y que cada evento sea uno que las reglas habrían aceptado en ese punto (§1.4). Si algo no cierra, devuelve `ESTADO_INCONSISTENTE` con el detalle | Recuperar la partida, auditar y permitir que el servidor recalcule lo que hizo el cliente. Una lista que solo se reproduce acepta eventos inventados |
| R-3 | **Contexto separado de las reglas.** Cada partida declara su contexto (diaria, práctica y, más adelante, libre, desafío o torneo). Las reglas no cambian según el contexto; sí cambian los parámetros (tiempo) y la visibilidad (qué se revela al final) | Las reglas dependen del modo de juego, no de detalles sueltos |
| R-4 | **Dos vistas: completa y pública.** La vista pública no incluye respuestas pendientes. **Limitación del prototipo:** sin servidor, el contenido completo (objetivo de Palabra oculta, grupos de Conexiones, lista y conjunto fuera de lista del Constructor, respuestas del Contrarreloj) está cargado en el navegador. La vista pública oculta las respuestas *en pantalla*, pero cualquiera con las herramientas del navegador puede leerlas. En el prototipo es un contrato de interfaz, no una protección. Con backend, el servidor guarda la vista completa y el cliente solo recibe la pública | Programar desde ya contra la vista pública hace que pasar al servidor no cambie la interfaz. La protección real empieza en el backend (E6) |
| R-5 | **El motor no tiene textos para el usuario.** Devuelve códigos (`NO_EXISTE`, `FALTA_CENTRAL`…) que la interfaz traduce | Internacionalización desde el inicio |
| R-6 | **Sin dependencias externas.** TypeScript estándar y `node:test` | Portabilidad; cero costo |
| R-7 | **Métricas separadas de la puntuación.** Las reglas registran hechos (intentos, tiempos, aciertos); la puntuación es otra capa que lee esos hechos | Se pueden programar las 4 disciplinas antes de cerrar las fórmulas |

### 1.2. Módulos

```
packages/engine/src/
  nucleo/          Tipos comunes: Partida, Evento, Accion, Resultado, Contexto.
                   Ciclo de vida, sincronizar (vencimiento), secuencia, replay y
                   verificación de coherencia.
  texto/           normalizar() y comparación de letras (R-11: una sola definición,
                   que el validador editorial importa desde acá).
  lexico/          Interfaz Lexico (existe, formas). Sin datos: se inyecta.
  contenido/
    huella/        Serialización canónica, comparación de cadenas, FNV-1a y esquema 1
                   (qué campos y colecciones de cada disciplina entran). Calcula y compara
                   huellas (R-14, §1.8). No conoce reglas de juego. Se implementa en E3.1.
    adaptador/     Del formato editorial (content/) a la definición de juego; exige contenido
                   aprobado en contexto diario. Se implementa en E3.8.
  disciplinas/
    palabra-oculta/   reglas · validacion · vista
    conexiones/       reglas · validacion · vista
    constructor/      reglas · validacion · vista
    contrarreloj/     reglas · validacion · vista
  metricas/        Hechos medibles de una partida terminada o en curso.
  puntuacion/      Una función por disciplina y versión. Lee métricas y parámetros.
  jornada/         Agrupa las 4 partidas del día: orden obligatorio, total, cierre UTC.
  index.ts         Fachada pública (lo único que importan la interfaz y el servidor).
```

Dependencias (las flechas indican "usa"):

```
            index (fachada)
           /    |     \      \
     jornada  disciplinas/*  puntuacion
        |      |   |    \       |
        |      | lexico  \   metricas
        |      |   |      \     |
        +--> nucleo <-- texto  contenido/adaptador
               |
               +--> contenido/huella
```

Reglas de dependencia:
- `texto` y `contenido/huella` no dependen de nadie.
- `nucleo` solo depende de `contenido/huella`, para calcular la huella al crear la partida y compararla al reconstruir.
- Nada importa `contenido/adaptador` salvo la fachada; el adaptador puede usar los tipos de `nucleo`, nunca al revés.
- La verificación de la estructura de juego de cada disciplina (16 palabras, 7 letras, mínimo de ejercicios) la hace la propia disciplina al crear la partida (PO-12, CX-11, CO-9, CR-8). `contenido/huella` solo verifica lo que necesita para que la serialización sea determinista (tipos, campos y unicidad, §1.8).
- Las disciplinas no se importan entre sí.
- `puntuacion` depende de `metricas`, nunca de las reglas internas de una disciplina.
- Nada del motor importa de `apps/`, de `tools/` ni de `node:*`.
- Una prueba estática lo verifica (NU-11), como la de `.pathname`, incluidas las reglas de `nucleo` y `contenido/huella`.

### 1.3. Responsabilidades

| Responsabilidad | Módulo | Entra | Sale |
|---|---|---|---|
| Reglas de cada disciplina | `disciplinas/*/reglas` | Estado + acción validada | Nuevos eventos y tipo de resultado (§1.5) |
| Validación de respuestas | `disciplinas/*/validacion` (usa `texto` y `lexico`) | Estado + acción cruda | Acción aceptada o rechazo con código |
| Cálculo de puntuaciones | `metricas` + `puntuacion` | Eventos + parámetros + versión | Puntos asegurados y desglose |
| Control del tiempo y estados | `nucleo` (ciclo de vida y `sincronizar`) | `ahora` (inyectado), `iniciadaEn`, duración | Estado del ciclo de vida; evento de cierre por tiempo cuando corresponde |
| Coherencia del replay | `nucleo` (parte genérica) + `disciplinas/*/reglas` (parte específica) | Definición + cabecera + eventos | Estado o `ESTADO_INCONSISTENTE` con detalle |
| Gestión del contenido | `contenido/adaptador` (E3.8) | Desafío editorial aprobado | Definición de juego, o `ERROR_CONTENIDO` |
| Huella de la definición | `contenido/huella` (serialización canónica y FNV-1a, todo en el mismo módulo) | Definición de juego + contexto, disciplina, versión de reglas y parámetros de la cabecera | Huella `{ algoritmo, esquema, valor }` (§1.8) |
| Proyección para la interfaz | `nucleo` + `disciplinas/*/vista` | Partida + `ahora` + visibilidad | Vista. Nunca modifica la partida |
| Comunicación con la interfaz | `index` (fachada) | Comandos | Resultado + vista pública |

### 1.4. Contrato con la interfaz y con el servidor (diseño, no código)

| Operación | Qué hace |
|---|---|
| `crearPartida(definicion, contexto, parametros, ahora)` | Verifica el contenido y que `parametros` sean los oficiales del contexto (ver `CONTEXTO_INCOHERENTE` abajo), calcula la huella (§1.8) y crea la partida en estado *no iniciada*, con una **cabecera** inmutable que guarda esa huella original (§4.2). No arranca el reloj |
| `iniciar(partida, ahora)` | Fija `iniciadaEn` y `venceEn = iniciadaEn + duración`. Idempotente: si ya estaba iniciada, no cambia nada |
| `sincronizar(partida, ahora)` | **Única operación que materializa el vencimiento.** Si la partida está en curso y `ahora ≥ venceEn`, devuelve la partida con un evento más, el de cierre por tiempo, con `en = venceEn`, e informa `cierre`. En cualquier otro caso devuelve la partida idéntica y sin `cierre`. Es idempotente |
| `aplicar(partida, accion, ahora)` | Primero llama a `sincronizar(partida, ahora)`: es la misma función, no una copia de su lógica. Si la partida quedó cerrada, rechaza con `TIEMPO_AGOTADO`. Si no, valida y aplica la acción. Devuelve un **Resultado** con uno de los cuatro tipos de §1.5 |
| `vista(partida, ahora, visibilidad)` | **Proyección pura:** tablero, tiempo restante, puntos asegurados y estado. **Nunca modifica la partida ni devuelve una partida nueva.** Si la partida está vencida y el cierre no está registrado, muestra el estado que daría `sincronizar` (terminada por tiempo, 0 ms restantes) y marca `cierrePendiente: true`. En visibilidad "pública" nunca incluye respuestas pendientes (con la limitación de R-4 en el prototipo) |
| `reconstruir(definicion, cabecera, eventos)` | Replay **con verificación**. Recibe por separado la definición de contenido que se quiere usar, la cabecera guardada (con la huella original) y la lista de eventos. Recalcula la huella de `definicion` con el algoritmo y el esquema que indica la cabecera y la compara con la original; después recalcula el estado desde cero y comprueba la coherencia (abajo). Devuelve el estado o `ESTADO_INCONSISTENTE` con el detalle de la primera falla. No recibe `ahora` y no materializa vencimientos: reconstruye lo que dicen los eventos. Si la partida reconstruida estaba en curso, quien llama aplica después `sincronizar` |

**Vencimiento: quién lo materializa y cómo se mantiene la coherencia.**

El cierre por tiempo es un evento como los demás y se guarda en la lista. Lo agrega **solo** `sincronizar`, directamente o a través de `aplicar`. `vista` lo calcula para mostrarlo, pero no lo guarda.

Invariantes, para cualquier partida `p` y cualquier momento `t` (se prueban en NU-4, NU-14, NU-19 y NU-20):

| # | Invariante |
|---|---|
| V-1 | `vista(p, t, …)` deja `p` exactamente igual (comparación profunda) y no devuelve ninguna partida |
| V-2 | `vista(p, t, …)` es igual a `vista(sincronizar(p, t).partida, t, …)`, salvo `cierrePendiente`: es `true` en la primera si el cierre faltaba, y `false` en la segunda. Tablero, tiempo restante, estado y puntos asegurados coinciden. Por construcción, `vista` proyecta sobre el resultado de `sincronizar` sin quedárselo |
| V-3 | **Idempotencia de `sincronizar`, en tres tramos.** (a) **Antes del vencimiento** (`t < venceEn`), o con la partida no iniciada, devuelve `p` idéntica y sin `cierre`. (b) **Al vencer:** la primera llamada con `t ≥ venceEn` sobre una partida en curso agrega **exactamente un** evento de cierre e informa `cierre`. (c) **Una vez terminada la partida**, sea por ese cierre materializado o por una regla, ninguna llamada posterior, con cualquier `t`, agrega eventos ni modifica la partida. Una llamada antes de `venceEn` seguida de otra después no viola la idempotencia: la segunda está en el tramo (b) y debe agregar el cierre |
| V-4 | El evento de cierre es siempre el mismo, sin importar cuándo ni por qué camino se materialice (con `sincronizar` en `venceEn`, 1 ms después o 1 hora después, o dentro de `aplicar`): misma `secuencia`, `en = venceEn` y mismos datos. Así, dos dispositivos o el prototipo y el servidor llegan a la misma lista |
| V-5 | `aplicar(p, a, t)` parte de `sincronizar(p, t).partida`, y la `vista` que devuelve es igual a `vista(resultado.partida, t, …)`. La interfaz nunca muestra un estado que `aplicar` no reconocería |

**Persistencia.** El motor no guarda nada (R-1). Quien lo llama, que es la interfaz en el prototipo y el servidor con backend, sigue una sola regla: **toda partida que el motor devuelve distinta de la recibida (`iniciar`, `aplicar`, `sincronizar`) se guarda y reemplaza a la anterior**. `vista` nunca devuelve una partida, así que nunca hay nada que guardar después de pedirla.

**Cuándo se llama a `sincronizar`.**
- Al cargar o recuperar una partida (desconexión, recarga).
- Cuando el cronómetro decorativo de la interfaz llega a 0.
- Cuando una vista llega con `cierrePendiente: true`.
- Antes de cualquier decisión que dependa de si una partida terminó: iniciar la siguiente disciplina (orden obligatorio, §4.5) o calcular el total de la jornada.
- Con backend: el servidor la llama antes de responder cualquier pedido sobre una partida.

Si nadie la llama (por ejemplo, porque el jugador cerró el navegador), no se pierde nada: la próxima llamada agrega el mismo cierre, con `en = venceEn` (V-4).

**De dónde sale la huella original.** La calcula `crearPartida` una sola vez y queda en la cabecera, que nunca se modifica. Se guarda junto con los eventos: en el prototipo, en el almacenamiento del dispositivo; con backend, en la fila de la partida en el servidor. Lo que se guarda de una partida es siempre el par **cabecera + eventos**; la definición de contenido se obtiene aparte, por `contenidoId`. Por eso la comparación tiene sentido: la huella original viene de la cabecera y la otra se calcula sobre la definición que se obtuvo ahora. Recalcular solo la huella actual no detectaría nada.

**Verificaciones de `reconstruir`.** Las genéricas son del núcleo y se prueban en E3.1. Las específicas son de cada disciplina y se prueban en su entrega. Se ejecutan **en el orden de la tabla**, y se informa la primera que falla; así el detalle de error es determinista.

| Verificación | Detalle si falla | Parte | Se prueba en |
|---|---|---|---|
| La cabecera está completa (identidad, `contenidoId`, huella con algoritmo, esquema y valor, versiones, parámetros) | `CABECERA_INVALIDA` | Genérica | E3.1 |
| Algoritmo y esquema de huella conocidos | `VERSION_DESCONOCIDA` | Genérica | E3.1 |
| `versionReglas` conocida para la `disciplina`, y `versionPuntuacion` registrada como compatible con esa `versionReglas` | `VERSION_DESCONOCIDA` | Genérica | E3.1 |
| **Validez del contexto:** el `contexto` es uno de los conocidos (hoy `diaria` y `practica`), y `parametros` es exactamente el juego oficial de parámetros para ese contexto, esa disciplina y esa `versionReglas`: mismas claves, sin faltantes ni sobrantes, y mismos valores. En esta etapa los dos contextos usan los valores aprobados (90/90/60/60 s, 6 intentos, 4 errores permitidos, 4 letras mínimas); no se agregan variantes | `CONTEXTO_INCOHERENTE` | Genérica (cada disciplina registra sus parámetros oficiales) | E3.1 + E3.2-E3.5 |
| La `disciplina` de la cabecera es la de `definicion` | `CONTENIDO_DISTINTO` | Genérica | E3.1 |
| La huella recalculada coincide con la original. Se calcula sobre el contenido de `definicion` **junto con `contexto`, `disciplina`, `versionReglas` y `parametros` de la cabecera** (§1.8). Por eso, si alguien cambia en la cabecera el contexto, los parámetros o la versión, la huella tampoco coincide. Esta es la **correspondencia con el contexto original**, distinta de la validez del contexto: una partida de práctica pasada a diaria tiene un contexto válido, pero no el original | `CONTENIDO_DISTINTO` | Genérica | E3.1 |
| `secuencia` empieza en 1 y es continua, sin huecos ni repetidos | `SECUENCIA_ROTA` | Genérica | E3.1 |
| Hay un solo evento de inicio, y es el primero. Sus datos cumplen `venceEn − iniciadaEn = parametros.duracionMs` de la cabecera | `INICIO_INVALIDO` | Genérica | E3.1 |
| Los momentos (`en`) no retroceden y ninguno es anterior a `iniciadaEn` | `TIEMPO_FUERA_DE_ORDEN` | Genérica | E3.1 |
| Ningún evento del jugador tiene `en ≥ venceEn` | `EVENTO_FUERA_DE_TIEMPO` | Genérica | E3.1 |
| Si hay cierre por tiempo, tiene `en = venceEn` exacto y no viene inmediatamente después de una acción finalizadora | `CIERRE_INVALIDO` | Genérica | E3.1 |
| No hay eventos después del fin, y hay como mucho un fin | `EVENTO_TRAS_FIN` | Genérica | E3.1 |
| **Acción finalizadora y su fin, consecutivos:** un fin por regla (motivo distinto de `tiempo`) tiene que cumplir tres condiciones. (a) Lo precede inmediatamente una acción del jugador: si la acción tiene `secuencia` n, el fin tiene n + 1. (b) Tiene exactamente el mismo `en` que esa acción. (c) Es el último evento. Un fin por regla sin acción inmediata antes, con un hueco de `secuencia` o con otro momento | `CIERRE_INVALIDO` | Genérica | E3.1 |
| **Fin faltante:** si las reglas dicen que una acción finaliza la partida, el evento siguiente tiene que ser su fin. Si falta, o si después siguen acciones, falla | `CIERRE_FALTANTE` | Genérica (la disciplina dice qué acción finaliza) | E3.1 + E3.2-E3.5 |
| Cada evento del jugador, revalidado con las reglas en ese punto, habría sido aceptado y produce exactamente el efecto registrado | `EVENTO_NO_VALIDO` | Específica | E3.2 a E3.5 |
| El motivo de fin registrado coincide con el que dan las reglas para la acción que lo precede (p. ej., `sin-vidas` solo tras el 5.º error). Un fin por regla después de una acción que según las reglas no finaliza también falla acá | `MOTIVO_FIN_INCORRECTO` | Específica | E3.1 (disciplina de prueba) + E3.2 a E3.5 |
| Si hay un estado o un puntaje guardados como caché, coinciden con los recalculados | `CACHE_DISTINTA` | Genérica | E3.1 (estado) y E3.6b (puntaje) |

Cada acción lleva `secuencia` (cuántos eventos espera que haya). Si no coincide, se rechaza con `SECUENCIA_INVALIDA`. Eso evita aplicar dos veces la misma acción por un reintento de red y detecta el desorden.

**"No permitir nuevos toques mientras se procesa"** (Conexiones): en el prototipo el motor responde en el acto. En el backend la interfaz bloquea la grilla hasta recibir la respuesta, y el motor rechaza por `secuencia` cualquier toque pensado sobre un estado viejo. La interfaz evita; el motor garantiza.

### 1.5. Resultados del motor: cuatro tipos (nuevo)

Cada llamada a `aplicar` devuelve exactamente uno de estos cuatro tipos. Son excluyentes: si una acción termina la partida, es **finalizadora**, aunque además acredite puntos.

| Tipo | Qué cambia en la partida | `secuencia` | Puntos | Ejemplo |
|---|---|---|---|---|
| **1. Rechazada** | **Nada por el rechazo.** No se agrega ningún evento por la acción rechazada. Única excepción: el cierre por tiempo, que es independiente de la acción (ver abajo) | No avanza por el rechazo | Ninguno | `NO_EXISTE` en Palabra oculta; `FUERA_DE_LISTA` en el Constructor |
| **2. Aceptada sin puntos** | Se agrega un evento del jugador y el estado cambia (selección, vidas, intentos, ejercicio actual) | +1 | No genera un hecho puntuable | Intento fallido en Palabra oculta; grupo incorrecto en Conexiones; fallo en el Contrarreloj |
| **3. Aceptada con puntos** | Se agrega un evento del jugador que genera un **hecho puntuable** (un acierto); la partida sigue en curso | +1 | Acredita en ese momento (P-13). El valor lo pone la capa de puntuación | Palabra encontrada en el Constructor; grupo resuelto en Conexiones; acierto en el Contrarreloj |
| **4. Finalizadora** | Se agrega el evento del jugador **y** el evento de fin, con el mismo momento. Estado terminal | +2 | Indica si fue puntuable y el motivo de fin | Resolver la palabra oculta; 5.º error en Conexiones; última palabra del Constructor |

Reglas comunes a los cuatro:
- El puntaje asegurado después de cualquier resultado es mayor o igual que antes (P-13, como principio).
- "Con puntos" significa que la acción **genera un hecho puntuable**; cuánto vale lo decide la fórmula aprobada en E3.6b. Así E3.2 a E3.5 pueden clasificar resultados sin depender de fórmulas que todavía no existen.
- Los rechazos no se guardan en la partida (R-13, aprobada). Si más adelante se quiere medir, por ejemplo, cuántas palabras fuera de lista intentan los jugadores, eso es telemetría de la interfaz, no estado del juego.

**Rechazos y cierre por tiempo.** El cierre por tiempo lo provoca el vencimiento, no el jugador. Por eso un rechazo puede llegar de dos formas:

| Caso | Qué pasa con la partida | Prueba |
|---|---|---|
| **Rechazo sin cierre por tiempo** (cualquier código salvo `TIEMPO_AGOTADO`, o `PARTIDA_TERMINADA` sobre una partida que ya estaba cerrada) | La partida devuelta es **idéntica** a la recibida: mismos eventos, misma `secuencia`, mismo estado | NU-13 |
| **Rechazo con cierre por tiempo** (la acción llega con `ahora ≥ venceEn` y la partida seguía en curso) | `aplicar` hace dos cosas separadas. Primero llama a `sincronizar`, que agrega el cierre por tiempo como consecuencia del vencimiento, con `en = venceEn`: es exactamente el evento que habría agregado `sincronizar` sola en ese momento (V-4). Después rechaza la acción con `TIEMPO_AGOTADO`. La partida devuelta es la recibida **más exactamente un evento**, el de cierre. La acción rechazada **no** se registra | NU-14 |

Dicho de otro modo:
- El rechazo en sí nunca modifica la partida.
- El cierre por tiempo sí puede modificarla, y lo informa en el campo `cierre` del resultado.
- El intento rechazado nunca se registra como evento, ni siquiera en el segundo caso.

**Estructura del resultado** (diseño, no código):

| Campo | Contenido |
|---|---|
| `tipo` | `RECHAZADA`, `ACEPTADA_SIN_PUNTOS`, `ACEPTADA_CON_PUNTOS` o `FINALIZADORA` |
| `codigo` | Motivo del rechazo (`NO_EXISTE`…) o hecho registrado (`INTENTO_FALLIDO`, `GRUPO_INCORRECTO`, `PALABRA_ENCONTRADA`…) |
| `puntuable` | Si generó un hecho puntuable (siempre `true` en el tipo 3; en el tipo 4 depende del caso; `false` en el 1 y el 2) |
| `motivoFin` | Solo en el tipo 4: `resuelta`, `sin-intentos`, `sin-vidas`, `completa` o `sin-ejercicios` |
| `cierre` | Solo si en esta llamada se registró el cierre por tiempo: momento (`venceEn`) y `secuencia` del evento de cierre |
| `partida`, `vista` | La partida resultante, que quien llama guarda si cambió, y su vista pública, igual a `vista(partida, ahora, "pública")` (V-5) |

**Clasificación por disciplina:**

| Disciplina | Rechazada | Aceptada sin puntos | Aceptada con puntos | Finalizadora |
|---|---|---|---|---|
| Todas | `NO_INICIADA`, `PARTIDA_TERMINADA`, `SECUENCIA_INVALIDA`, `TIEMPO_AGOTADO` | — | — | — |
| Palabra oculta | `CARACTERES_INVALIDOS`, `LARGO_INCORRECTO`, `NO_EXISTE` (P-1), `REPETIDA` (P-2) | Intento válido que no resuelve, del 1.º al 5.º | — | Intento que resuelve (`resuelta`, puntuable). 6.º intento fallido (`sin-intentos`; puntuable solo si P-10 aprueba puntuación parcial) |
| Conexiones | `PALABRA_INVALIDA`, `YA_RESUELTA`, `GRUPO_REPETIDO` (P-3; la 4.ª selección no se aplica y quedan 3 marcadas) | Seleccionar o desmarcar (1.ª a 3.ª); 4.ª selección que forma un grupo incorrecto, del 1.er al 4.º error | 4.ª selección que resuelve un grupo, cuando quedan otros | 4.ª selección que resuelve el último grupo (`completa`, puntuable). 5.º error (`sin-vidas`, no puntuable) |
| Constructor | `MUY_CORTA`, `FALTA_CENTRAL`, `LETRA_FUERA`, `YA_ENCONTRADA`, `FUERA_DE_LISTA` (rechazo informativo: «Existe, pero no está en la lista de hoy», D10), `NO_EXISTE` | — | Palabra de la lista, cuando quedan otras | Última palabra de la lista (`completa`, puntuable, P-8) |
| Contrarreloj | `FUERA_DE_TURNO`, `OPCION_INVALIDA`, `LETRAS_INCORRECTAS` (P-9) | Respuesta incorrecta: no suma y avanza | Respuesta correcta: suma y avanza | Respuesta al último ejercicio (`sin-ejercicios`, P-12; puntuable si acertó) |

`FUERA_DE_LISTA` es rechazada y no "aceptada sin puntos" porque no cambia nada de la partida: no entra en encontradas, no cuenta para el progreso y no penaliza (D10). Lo que la distingue de los otros rechazos es solo el código, que la interfaz traduce con un mensaje distinto. (seguro: es coherente con D10; si preferís registrarla en la partida, pasa al tipo 2 sin otro efecto.)

### 1.6. Léxico y licencia

Palabra oculta necesita validar cualquier intento contra el diccionario completo (A: flexiones; D11: formas con pronombres pegados). En el prototipo sin servidor ese diccionario viaja al navegador:
- Formas normalizadas de 4 a 7 letras: **75.561**, unos 560 KB sin comprimir y **unos 160 KB con gzip** (seguro, medido el 2026-12-21).
- Es un derivado de RLA-ES. Sale bajo MPL, sin frecuencias (wordfreq, CC BY-SA, nunca llega al cliente).

El Constructor **no** necesita el diccionario completo (R-8, confirmado): el sistema editorial calcula, para cada panel, qué palabras existen fuera de la lista. Ese conjunto se guarda con el contenido y alcanza para responder «Existe, pero no está en la lista de hoy». Ese conjunto también es un derivado de RLA-ES y lleva el mismo tratamiento de licencia.

**Licencia y atribución (documentadas, no certificadas).**
- Dónde está documentado: `docs/licencias/informe-licencias.md` (E1).
- Qué se aplica a cada archivo derivado que llegue al cliente (léxico de Palabra oculta y conjuntos fuera de lista): aviso MPL 2.0 en la cabecera del archivo, mención de RLA-ES en la pantalla de Créditos e indicación de dónde obtener la fuente original (probable: es lo que pide la MPL para distribuir archivos cubiertos; lo confirma quien haga la revisión legal).
- **La aprobación técnica de R-8 y R-12 no equivale a una certificación legal.** El informe de licencias es mi lectura de los textos de licencia, no asesoramiento jurídico. Antes de abrir el juego al público, conviene que lo revise alguien con competencia legal. Mientras sea un prototipo privado o una beta cerrada, el riesgo es bajo (probable).

### 1.7. Qué protege el prototipo y qué no

Resumen de la limitación de R-4, para que no se lea de más:

| Dato | En el prototipo | Con backend |
|---|---|---|
| Respuestas pendientes | Ocultas en pantalla, **legibles** con herramientas del navegador | Solo en el servidor |
| Reloj | El del dispositivo: cambiar la hora altera la partida | `ahora` lo pone el servidor |
| Lista de eventos guardada en el dispositivo | Editable; `reconstruir` detecta incoherencias, pero no puede detectar eventos inventados que sean coherentes | El servidor genera los eventos |
| Puntaje | Calculado en el navegador | Calculado en el servidor |

Por eso el prototipo no tiene ranking (riesgo 2, §6.4).

### 1.8. Huella de la definición (R-14, aprobada)

**Para qué sirve:** detectar que una partida se reconstruye con una definición distinta de la que se jugó, por ejemplo, después de corregir un contenido ya publicado (P-23). **No sirve para:** proteger contra trampas.

**Algoritmo:** FNV-1a de 64 bits sobre bytes.
- Base inicial `0xcbf29ce484222325`; primo `0x100000001b3`; para cada byte: XOR y después multiplicación módulo 2^64.
- Se implementa con `BigInt` (estándar desde ES2020), sin dependencias, en `contenido/huella`, junto con la serialización canónica (§1.2).
- Resultado: 16 caracteres hexadecimales en minúsculas.
- Vectores de prueba (seguro, verificados hoy con una implementación de referencia): `""` → `cbf29ce484222325`; `"a"` → `af63dc4c8601ec8c`; `"foobar"` → `85944171f73967e8`.

**Qué se guarda en la cabecera:** `huella = { algoritmo: "fnv1a-64", esquema: 1, valor: "<16 hex>" }`.
- `algoritmo` identifica la función de hash.
- `esquema` identifica qué campos entran y cómo se serializan.
- Cambiar cualquiera de las dos cosas obliga a subir su identificador. El motor conserva los esquemas y algoritmos anteriores para poder reconstruir partidas viejas. Uno desconocido da `VERSION_DESCONOCIDA`.

**Entrada del cálculo (esquema 1).** El adaptador arma un objeto **solo** con los campos de las tablas siguientes, con estos nombres exactos. No entra ningún otro campo, aunque exista en el contenido editorial. En el esquema 1 todos los campos son obligatorios, y una lista puede estar vacía pero no ausente.

| Clave | Tipo | Contenido | Por qué entra |
|---|---|---|---|
| `esquema` | entero | `1` | La versión forma parte de la entrada |
| `contexto` | cadena | `diaria` o `practica` (los conocidos hoy) | Diaria y práctica no son la misma partida aunque compartan parámetros: el contexto puede afectar la visibilidad y el comportamiento (R-3) |
| `disciplina` | cadena | `palabra-oculta`, `conexiones`, `constructor` o `contrarreloj` | Define qué reglas se aplican |
| `versionReglas` | entero | Versión de las reglas de la disciplina | Las mismas acciones con otras reglas dan otro resultado |
| `parametros` | objeto | Palabra oculta: `duracionMs`, `intentos`. Conexiones: `duracionMs`, `erroresPermitidos`. Constructor: `duracionMs`, `largoMinimo`. Contrarreloj: `duracionMs`. Todos enteros | Cambian el resultado |
| `contenido` | objeto | Según la disciplina (tabla siguiente) | Cambian el resultado |

| Disciplina | `contenido` (claves exactas y tipos) | Queda afuera (no afecta reglas ni resultados) |
|---|---|---|
| Palabra oculta | `objetivo`: cadena, tal como se muestra al final (con tildes). `lexico`: objeto `{ id: cadena, huella: cadena de 16 hex }` | Definición o pista editorial, notas, autor, estado de revisión |
| Conexiones | `palabras`: lista de 16 objetos `{ id: cadena, texto: cadena }`. `grupos`: lista de 4 objetos `{ nivel: entero, ids: lista de 4 cadenas }`. `ordenGrilla`: lista de 16 cadenas (`id`) | Nombre visible de cada categoría y su explicación, notas, autor |
| Constructor | `letras`: lista de 7 cadenas de una letra, en el orden del panel, incluida la central. `central`: cadena de una letra. `lista`: lista de cadenas. `fueraDeLista`: lista de cadenas | Notas, frecuencias, autor |
| Contrarreloj | `ejercicios`: lista de objetos `{ tipo: cadena, enunciado: cadena, opciones: lista de cadenas (vacía en el anagrama), respuesta: cadena, dificultad: entero }` | Textos de ayuda, notas, autor |

Dos aclaraciones sobre lo que queda afuera (aprobadas):
- Corregir un error de tipeo en el nombre de una categoría no cambia la huella, y las partidas viejas siguen reconstruyéndose.
- El léxico completo entra solo en Palabra oculta, a través de su huella. El Constructor usa la lista competitiva y el conjunto precalculado fuera de lista, que ya entran. En el Contrarreloj solo vale la respuesta editorial (P-11).

**Comparación de cadenas (la única que se usa para ordenar).** Para comparar dos cadenas `a` y `b`:
1. Se normalizan las dos a **NFC**.
2. Se codifican en **UTF-8**.
3. Se comparan **byte a byte como enteros sin signo (0 a 255)**. Decide el primer byte distinto, y el menor va primero.
4. Si una es prefijo de la otra, la más corta va primero. Si son iguales byte a byte, son la misma cadena (ver unicidad).

Este orden es exactamente el de **puntos de código Unicode** (seguro: es una propiedad de diseño de UTF-8). Queda **prohibido** usar:
- El `sort()` por defecto de JavaScript, o `<` entre cadenas: comparan unidades UTF-16 y difieren del orden anterior en los caracteres de fuera del plano básico. Por ejemplo, ordenan `😀` (U+1F600) antes que `～` (U+FF5E).
- `localeCompare`, `Intl.Collator` o cualquier orden según idioma: dependen de la versión del navegador.

Consecuencia visible: el orden no es alfabético español. Las mayúsculas van antes que las minúsculas, y `ñ` y las vocales con tilde van después de `z` (`Z` < `a` < `n` < `z` < `á` < `é` < `ñ`). No importa, porque este orden solo se usa para la huella, nunca para mostrar.

**Colecciones sin orden significativo (lista cerrada del esquema 1).** Estas cinco se ordenan antes de serializar. **Cualquier otra lista se serializa en el orden en que viene**, porque su orden afecta al juego: `letras`, `ordenGrilla`, `ejercicios` y `opciones`.

| Colección | Elementos | Clave de orden | Desempate |
|---|---|---|---|
| Conexiones `palabras` | Objetos `{ id, texto }` | `id`, con la comparación de cadenas | No hace falta: los `id` son únicos |
| Conexiones `grupos[i].ids` | Cadenas | El propio valor, con la comparación de cadenas | No hace falta: únicos |
| Conexiones `grupos` | Objetos `{ nivel, ids }`, con `ids` **ya ordenado** | 1.º `nivel`, como entero ascendente | 2.º `ids[0]`, el primer `id` del grupo ya ordenado, con la comparación de cadenas. Como un `id` no puede estar en dos grupos, dos grupos nunca empatan en los dos criterios |
| Constructor `lista` | Cadenas | El propio valor | No hace falta: únicos |
| Constructor `fueraDeLista` | Cadenas | El propio valor | No hace falta: únicos |

**Unicidad obligatoria (después de NFC).** Si no se cumple, es `ERROR_CONTENIDO` y no se calcula ninguna huella. Así ningún orden depende del algoritmo de ordenamiento ni de su estabilidad.
- Conexiones: los 16 `id` son distintos; cada `id` aparece en exactamente un grupo; `ordenGrilla` contiene exactamente esos 16 `id`.
- Constructor: sin repetidos dentro de `lista` ni dentro de `fueraDeLista`, y ninguna palabra en las dos.
- Claves de objeto: nunca repetidas (las fija el esquema).

**Gramática de salida (esquema 1).** Define los bytes exactos:
1. **Valores permitidos:** objeto, lista, cadena y entero. No se admiten booleanos, `null`, `undefined`, decimales, `NaN` ni infinito: cualquiera de ellos es `ERROR_CONTENIDO`.
2. **Objeto:** `{`, luego los pares `clave:valor` separados por `,`, y al final `}`. Las claves van ordenadas con la comparación de cadenas, cada clave se escribe como cadena (regla 5), y no hay espacios en ningún lugar.
3. **Lista:** `[`, los valores separados por `,` y `]`, sin espacios.
4. **Entero:** solo enteros seguros (`Number.isSafeInteger`), en decimal. Sin signo `+`, sin ceros a la izquierda y sin exponente. Los negativos llevan `-`. El cero es `0`, nunca `-0`.
5. **Cadena:** primero se normaliza a NFC. Después se escribe entre comillas dobles `"`, y solo se escapan estos caracteres:
   - `"` como `\"` y `\` como `\\`.
   - U+0008, U+0009, U+000A, U+000C y U+000D como `\b`, `\t`, `\n`, `\f` y `\r`.
   - El resto de U+0000 a U+001F como `\u00xx`, con hexadecimal en minúsculas.
   - Todo lo demás va literal, sin escapar: letras con tilde, `ñ`, U+2028, U+2029 y emoji.
   - Una cadena con surrogates sueltos (UTF-16 mal formado) es `ERROR_CONTENIDO`.
   
   Con esas reglas, el resultado coincide con `JSON.stringify` de una cadena bien formada (seguro para las cadenas probadas hoy; NU-18 lo fija como prueba).
6. **Codificación:** el texto completo se convierte a UTF-8 con `TextEncoder`, sin BOM y sin salto de línea final. Esos bytes son la entrada de FNV-1a.

**Huella del léxico** (la usa el campo `lexico.huella` de Palabra oculta). La calcula `tools/dictionary` al generar el léxico:
1. Toma las formas en NFC, sin repetidos.
2. Las ordena con la misma comparación de cadenas.
3. Las une con `\n` (U+000A), sin salto al final.
4. Codifica el resultado en UTF-8 y le aplica FNV-1a.

**Vector de referencia** (seguro: calculado hoy con una implementación descartable que sigue estas reglas al pie de la letra; no forma parte del repo). Es un Constructor inventado para la prueba, no contenido real. La entrada llega desordenada y con `mañana` escrita en NFD (`n` + U+0303):

- Entrada: `contexto diaria`, `versionReglas 1`, `esquema 1`, `disciplina constructor`, `parametros { largoMinimo 4, duracionMs 60000 }`, `contenido { lista [tomate, mañana(NFD), nata, mano], letras [m, a, ñ, n, o, t, e], central a, fueraDeLista [meta, anota] }`
- Texto canónico exacto:

```
{"contenido":{"central":"a","fueraDeLista":["anota","meta"],"letras":["m","a","ñ","n","o","t","e"],"lista":["mano","mañana","nata","tomate"]},"contexto":"diaria","disciplina":"constructor","esquema":1,"parametros":{"duracionMs":60000,"largoMinimo":4},"versionReglas":1}
```

- Longitud: **271 bytes** UTF-8.
- Huella: **`293a79650a703ab0`**.
- Misma entrada con `contexto practica` (mismos parámetros): 273 bytes, huella **`f22bb57b2cb83da9`**. Sirve para probar que el contexto cambia la huella.
- Los tres valores se calcularon con dos implementaciones descartables independientes, una en JavaScript y otra en Python, y coinciden (seguro).

Vector de grupos de Conexiones (solo el ordenamiento). La entrada `[{nivel 2, ids [c4,c1,c3,c2]}, {nivel 1, ids [b2,b1,b4,b3]}, {nivel 1, ids [a9,a10,a2,a1]}]` se serializa así:

```
[{"ids":["a1","a10","a2","a9"],"nivel":1},{"ids":["b1","b2","b3","b4"],"nivel":1},{"ids":["c1","c2","c3","c4"],"nivel":2}]
```

Los dos grupos de nivel 1 se desempatan por `a1` < `b1`. Además, `a10` va antes que `a2`, porque la comparación es por bytes y no numérica.

**Límites (documentados).**
- **Colisiones:** con 64 bits, que dos definiciones distintas den la misma huella por accidente es despreciable para la cantidad de contenidos de este juego (seguro: la probabilidad de alguna colisión entre n definiciones es del orden de n²/2^65). Pero **no es imposible**, y FNV-1a no está diseñado para resistir colisiones buscadas a propósito.
- **No es antifraude:** cualquiera puede recalcularla, y quien edite el contenido y la cabecera a la vez pasa la verificación. La integridad real de las partidas competitivas depende del servidor (E6), no de esta huella.

---

## 2. Especificación funcional por disciplina

Para todas las disciplinas:
- Una acción que llega con `ahora ≥ venceEn`: rechazada con `TIEMPO_AGOTADO`, y se registra el cierre por tiempo (§1.5, §4).
- Acciones después de terminada: rechazada con `PARTIDA_TERMINADA`.
- Contenido inválido al crear la partida: `ERROR_CONTENIDO`, y la partida no se puede iniciar.
- El tipo de resultado de cada caso está en la tabla de §1.5.

### 2.1. Palabra oculta

**Entradas:** `intentar(palabra)`. El armado letra por letra (teclado, borrar) es de la interfaz.

**Validación,** en este orden. Todas son rechazos: no consumen intento ni cambian nada.

| Orden | Condición | Código | Decisión |
|---|---|---|---|
| 1 | Caracteres fuera de a-z, ñ, vocales con tilde, ü | `CARACTERES_INVALIDOS` | R |
| 2 | Largo distinto al objetivo, contado después de normalizar | `LARGO_INCORRECTO` | R |
| 3 | No existe en el léxico (incluye formas con pronombres pegados, D11) | `NO_EXISTE` | P-1 aprobada |
| 4 | Ya la intentó antes | `REPETIDA` | P-2 aprobada |

**Evaluación:**
- Se normaliza: sin tildes ni diéresis; la ñ es una letra distinta (A).
- Cada letra recibe *correcta*, *presente* o *ausente*, con el algoritmo de dos pasadas: primero las correctas y después las presentes hasta agotar la cantidad de esa letra en el objetivo.
- El motor devuelve códigos, no colores. La interfaz decide color, forma e ícono (A, accesibilidad).
- La vista incluye el estado acumulado del teclado.

**Fin de la partida:**
- **Resuelta:** el intento coincide con el objetivo.
- **Sin intentos:** 6 intentos válidos sin acertar. **No se revela la palabra** (A).
- **Tiempo agotado:** 90 s (A, parámetro).

**Casos límite:**
- `camion` resuelve `camión`; al final se muestra `CAMIÓN` (A).
- `ano` ≠ `año` (A).
- Letras repetidas: `perro` contra `pesar`; `lleno` contra `llama`.
- `cortes` y `cortés` son un solo intento.
- Último intento en el último milisegundo antes del vencimiento.

**Pendiente:** puntuación parcial al fallar (P-10, simulador).
**Explícitamente afuera:** comodines (A: solo modo libre).

### 2.2. Conexiones

**Entradas:**
- `tocar(palabraId)`: si no estaba seleccionada, la selecciona; si estaba, la desmarca (A).
- Al llegar a 4 seleccionadas, el motor **confirma automáticamente** en la misma acción (A).

**Validación:**

| Condición | Código | Decisión |
|---|---|---|
| Id inexistente | `PALABRA_INVALIDA` | R |
| Palabra de un grupo ya resuelto | `YA_RESUELTA` | R |
| Grupo idéntico a uno ya fallado | `GRUPO_REPETIDO`: rechazo sin perder vida; la 4.ª selección no se aplica | P-3 aprobada |

**Evaluación:**
- Si las 4 forman exactamente una categoría: se resuelve, se revela la categoría y las palabras salen de la grilla (A).
- Si no: se desmarcan todas y se suma un error (A).

**Fin de la partida:**
- **Completa:** 4 grupos resueltos.
- **Sin vidas (P-4, corregida):** se permiten **cuatro errores**; la partida termina **al quinto**. Parámetro `erroresPermitidos = 4`; termina cuando los errores superan ese número. La vista muestra los errores que quedan antes del fin.
- **Tiempo agotado:** 90 s (A).

**Al terminar sin completar:** no se revelan las categorías no resueltas en competitivo (P-5 aprobada).

**Orden de la grilla:** fijo, derivado del contenido y de una semilla del día, igual para todos (P-6 aprobada). Sin botón de mezclar.

**Casos límite:**
- Tocar 4 veces la misma palabra: seleccionar, desmarcar, seleccionar, desmarcar; nunca confirma.
- La 4.ª selección justo al vencimiento.
- Último grupo: no se resuelve solo; el jugador lo toca (P-7 aprobada).
- Palabras con la misma forma normalizada en dos grupos: el validador editorial lo impide; el motor lo verifica al crear la partida.
- 4.º error: la partida sigue; 5.º error: termina.

**Explícitamente afuera:** la pista "te falta una".

### 2.3. Constructor

**Entradas:** `enviar(palabra)`. Tocar fichas, borrar y limpiar son de la interfaz (A). El motor ofrece `letrasPermitidas` como ayuda no autoritativa.

**Validación,** en este orden. Ninguna resta puntos (A):

| Orden | Condición | Código | Tipo |
|---|---|---|---|
| 1 | Menos de 4 letras | `MUY_CORTA` | Rechazada |
| 2 | No contiene la letra central | `FALTA_CENTRAL` | Rechazada |
| 3 | Usa una letra fuera del panel | `LETRA_FUERA` | Rechazada |
| 4 | Ya la encontró | `YA_ENCONTRADA` | Rechazada |
| 5 | Está en la lista competitiva | `PALABRA_ENCONTRADA` | Aceptada con puntos (o finalizadora si es la última) |
| 6 | Existe, pero no está en la lista (incluye pronombres pegados, D11), según el conjunto precalculado (R-8) | `FUERA_DE_LISTA`: «Existe, pero no está en la lista de hoy», 0 puntos, sin penalidad (D10) | Rechazada (informativa) |
| 7 | No existe | `NO_EXISTE` | Rechazada |

Las tildes no impiden validar (A). Las letras se pueden repetir (A).

**Fin de la partida:**
- **Tiempo agotado:** 60 s (A).
- **Completa:** encontró todas las palabras; termina en ese momento (P-8 aprobada).

**Vista:** letras, central, encontradas y progreso ("12 de 26"). Nunca las pendientes, ni durante ni al final en competitivo (A).

**Casos límite:**
- Palabra con la central repetida (`papa`).
- Palabra con tilde que coincide normalizada.
- Mayúsculas o espacios en los bordes: se normaliza y se recorta.
- Una palabra en la lista y en el conjunto fuera de lista a la vez: `ERROR_CONTENIDO` al crear la partida.

### 2.4. Contrarreloj

**Entradas:** `responder(indice, respuesta)`. La respuesta es una opción o un texto (anagrama).

**Validación:**

| Condición | Código | Decisión |
|---|---|---|
| Índice distinto del ejercicio actual | `FUERA_DE_TURNO` | R |
| Opción inexistente | `OPCION_INVALIDA` | R |
| Anagrama con otras letras que las del ejercicio | `LETRAS_INCORRECTAS`: rechazo, no avanza | P-9 aprobada |

**Evaluación:**
- Acierta: suma y pasa al siguiente (A).
- Falla: no suma y pasa al siguiente (A).
- El cronómetro no se detiene (A).
- Anagramas: solo vale la respuesta del contenido (P-11 aprobada).

**Fin de la partida:**
- **Tiempo agotado:** 60 s (A).
- **Sin ejercicios:** termina; el contenido garantiza un mínimo de 20 (P-12 aprobada).

**Rotación y dificultad:** el orden lo fija el contenido (validador E1). El motor no reordena.

**Casos límite:**
- Doble toque: la segunda respuesta se rechaza por `FUERA_DE_TURNO` o por `secuencia`.
- Respuesta en el último milisegundo.
- Contenido con 0 ejercicios: `ERROR_CONTENIDO`.

---

## 3. Sistema de puntuación

### 3.1. Lo que está definido

- Máximo de 1000 por disciplina y 4000 por día; cada disciplina pesa 25 % (A).
- Proporción precisión/velocidad inicial del brief: Palabra oculta 80/20, Conexiones 80/20, Constructor 60/40, Contrarreloj 50/50 ("fórmulas no aprobadas").
- Palabra oculta: 800 por resolver y hasta 200 por intentos y tiempo. Sin resolver no recibe los 800 (A).
- Constructor: 600 por cantidad, 250 por longitud, 150 por velocidad (en conflicto con la tabla; P-14).
- "Complejidad" en el Constructor se mide solo por la longitud (P-18 aprobada).
- **Principio aprobado (P-13):** el puntaje asegurado nunca disminuye y se acredita de forma progresiva, en el momento de cada hecho puntuable. **Lo que no está cerrado:** cómo entra la velocidad en cada acreditación (depende de P-16).
- La diaria no se normaliza por dificultad (P-15 aprobada).
- Puntuación parcial visible; quien abandona conserva lo obtenido (A).
- Fórmulas públicas (A). Una palabra fuera de lista vale 0 (D10).

### 3.2. Huecos que siguen abiertos

| # | Problema | Qué hace falta | Cuándo |
|---|---|---|---|
| 1 | Constructor: velocidad al 15 % (600/250/150) o al 40 % (tabla) | P-14 | Simulador (E3.6a) |
| 2 | Velocidad sin definir en las 4 disciplinas, compatible con la acreditación progresiva de P-13 | P-16 | Simulador |
| 3 | Palabra oculta sin resolver: ¿puntuación parcial? | P-10 | Simulador |
| 4 | Fórmula de Conexiones (puntos por grupo, peso de los niveles, efecto de los errores sobre el máximo) | P-17 | Simulador |
| 5 | Contrarreloj: puntos por ejercicio y techo | P-19 | Datos de E4 |
| 6 | Redondeo | R-9: enteros, hacia abajo en cada evento | Aprobado como orientación |

### 3.3. Cómo queda preparado el motor sin cerrar fórmulas

- `metricas` registra todos los hechos con su momento: intentos (Palabra oculta), grupos con nivel y errores (Conexiones), palabras con largo (Constructor), aciertos y fallos con dificultad (Contrarreloj).
- `puntuacion/<disciplina>/v1` es una función pura de (métricas, parámetros). Cada partida guarda `versionPuntuacion`.
- El **simulador de perfiles** (experto rápido, promedio, lento preciso, errático, abandono temprano) muestra cómo puntuaría cada alternativa con el contenido del 04/01. Vos elegís con los números a la vista (E3.6a), y recién después se implementa (E3.6b).

---

## 4. Tiempo y estados

### 4.1. Ciclo de vida (igual para las 4)

```
 no-iniciada ──iniciar──▶ en-curso ──(acción finalizadora)──▶ terminada{motivo}
                             │
                             └──(sincronizar con ahora ≥ venceEn)──▶ terminada{tiempo}
```

La transición por tiempo existe en la lista de eventos solo cuando `sincronizar` la materializó. Antes de eso, `vista` la muestra como `cierrePendiente` (§1.4).

`motivo`: `resuelta`, `sin-intentos`, `sin-vidas`, `completa`, `sin-ejercicios` o `tiempo`. *Terminada* es final: no hay reinicio (A).

### 4.2. Representación

| Campo | Contenido |
|---|---|
Una partida guardada tiene tres partes:

| Parte | Campo | Contenido |
|---|---|---|
| **Cabecera** (inmutable, la escribe `crearPartida`) | `id`, `disciplina`, `contexto` | Identidad y contexto |
| | `contenidoId` | Qué contenido se jugó (para obtener la definición) |
| | `huella` | `{ algoritmo, esquema, valor }`: huella **original** de la definición (§1.8) |
| | `versionReglas`, `versionPuntuacion` | Con qué reglas y fórmula |
| | `parametros` | `duracionMs` (90.000 / 90.000 / 60.000 / 60.000, A) y los propios de cada disciplina |
| **Eventos** (solo se agregan) | `eventos[]` | `{ secuencia, tipo, datos, en }`. Contiene el inicio (con `iniciadaEn` y `venceEn`), las acciones aceptadas y el fin, que puede ser por regla o por tiempo. **Nunca** contiene acciones rechazadas (R-13) |
| **Caché** (opcional) | `estado` | Derivado. `reconstruir` verifica que coincida |

### 4.3. Reglas de tiempo

- **Vencimiento perezoso:** sin temporizadores. El fin por tiempo lo agrega `sincronizar` (sola o dentro de `aplicar`), siempre con `en = venceEn`. `vista` no lo agrega: lo proyecta y avisa con `cierrePendiente`. Reconectarse tarde no cambia el resultado (V-4). Contrato completo en §1.4, "Vencimiento: quién lo materializa".
- **Límite exclusivo:** `ahora < venceEn` vale; `ahora = venceEn` ya no (R-10).
- **Desconexión:** un hueco entre dos `ahora`. Al volver se reconstruye, se llama a `sincronizar`, se guarda la partida si cambió y se muestra el tiempo restante (A).
- **Nunca se interpreta como abandono ni trampa** (A).
- **El cronómetro en pantalla es decorativo:** la verdad es `venceEn`.

### 4.4. Ahora y con backend

| Comportamiento | Prototipo local | Requiere backend |
|---|---|---|
| Reglas, validación, vencimiento, replay con verificación, secuencia, tipos de resultado | Sí | — |
| Desconexión y recuperación | Simulable con eventos guardados en el dispositivo | Guardado en el servidor |
| Reloj no manipulable | **No** (§1.7) | `ahora` lo pone el servidor |
| Respuestas ocultas | **No**: la vista pública oculta en pantalla, pero el contenido completo está en el navegador (R-4, §1.7) | La vista pública sale del servidor |
| Tolerancia de red en el vencimiento | No aplica | P-20 (E6) |
| Misma partida en dos dispositivos | No aplica | `secuencia`; se prueba en E6 |

### 4.5. La jornada

- 4 partidas por jornada, identificadas por la fecha UTC (D3).
- Total = suma de los puntos asegurados. Una partida no iniciada al cierre vale 0 (A).
- **Orden obligatorio (P-22, decidido):** 1. Palabra oculta, 2. Conexiones, 3. Constructor, 4. Contrarreloj. Es igual para todos. Una disciplina solo se puede iniciar si la anterior está *terminada*, por cualquier motivo (incluido el tiempo). La jornada decide sobre la partida anterior ya pasada por `sincronizar`, así que una anterior vencida cuenta como terminada aunque su cierre no estuviera guardado. Si no, `iniciar` se rechaza con `FUERA_DE_ORDEN`. Técnicamente el orden es un parámetro de la jornada, para no escribirlo en varios lugares del código, pero su valor está decidido y no cambia sin una nueva decisión tuya.
- **Cruce del cierre (P-21 aprobada):** una partida iniciada antes del cierre puede terminar después y cuenta para el día en que empezó. El cierre solo bloquea *iniciar*. Consecuencia del orden obligatorio: si una partida termina después del cierre, la siguiente ya no se puede iniciar ese día y vale 0.

---

## 5. Plan de pruebas

Convenciones: pruebas con `ahora` fijo y un léxico de prueba inventado, como en E1. Las pruebas de propiedades usan un generador pseudoaleatorio con semilla escrito en el repo, sin dependencias.

### 5.1. Núcleo (NU), todas en E3.1 salvo NU-12

El núcleo se prueba con una **disciplina de prueba** mínima (por ejemplo, "sumar 1 hasta 3"), que vive solo en las pruebas, no se exporta y no es una disciplina del juego. Sirve para probar ciclo de vida, eventos, tipos de resultado y replay sin depender de ninguna de las cuatro disciplinas reales.

| Id | Caso | Tipo |
|---|---|---|
| NU-1 | Iniciar dos veces no cambia `iniciadaEn` | Unitaria |
| NU-2 | Acción antes de iniciar: rechazada `NO_INICIADA` | Unitaria |
| NU-3 | Acción en `venceEn − 1 ms` vale; en `venceEn`, rechazada `TIEMPO_AGOTADO` con `cierre` (detalle en NU-14) | Límite |
| NU-4 | **Desconexión, vista y sincronización:** una partida en curso sin cierre, 1 hora después de `venceEn`. (a) `vista` muestra terminada por tiempo, 0 ms restantes y `cierrePendiente: true`, y la partida de entrada queda idéntica (V-1). (b) `sincronizar` agrega exactamente un evento, el cierre con `en = venceEn`. (c) `vista` sobre la partida sincronizada coincide con (a), salvo `cierrePendiente: false` (V-2) | Desconexión |
| NU-5 | `secuencia` repetida (reintento): rechazada; partida idéntica | Inconsistencia |
| NU-6 | `secuencia` con salto: rechazada | Inconsistencia |
| NU-7 | Acción después de terminada: rechazada `PARTIDA_TERMINADA` | Unitaria |
| NU-8 | **Replay genérico** con la disciplina de prueba: reconstruir desde los eventos da exactamente el mismo estado, en partidas terminadas por tiempo, por regla y en curso | Integración |
| NU-9 | Serializar a JSON y volver no cambia nada | Integración |
| NU-10 | **Coherencia genérica:** una lista manipulada da `ESTADO_INCONSISTENTE` con el detalle correcto en cada caso de la tabla de §1.4 marcado "Genérica" (secuencia rota, inicio inválido, tiempo fuera de orden, evento fuera de tiempo, cierre por tiempo inválido, evento tras el fin, versión desconocida, caché distinta). Cabecera y huella se prueban aparte en NU-16 y NU-17, finalizadora y fin en NU-22, y contexto en NU-23 | Inconsistencia |
| NU-11 | El motor no importa `node:*`, `apps/` ni `tools/` | Estática |
| NU-12 | Propiedad: 1.000 secuencias aleatorias nunca dan un puntaje negativo, nunca superan 1000 y nunca hacen bajar el asegurado (va en E3.6b) | Propiedades |
| NU-13 | **Rechazos sin cierre por tiempo:** para cada código de rechazo genérico (`NO_INICIADA`, `PARTIDA_TERMINADA`, `SECUENCIA_INVALIDA`) y los de la disciplina de prueba, la partida devuelta es **idéntica** a la recibida (comparación profunda de cabecera, eventos y caché), la `secuencia` no avanza y el resultado no trae `cierre`. Además: aceptada agrega exactamente 1 evento; finalizadora agrega 2 y deja estado terminal; los cuatro tipos son excluyentes | Unitaria |
| NU-14 | **Rechazo con cierre por tiempo:** acción con `ahora ≥ venceEn` sobre una partida en curso. El resultado es `RECHAZADA` con `TIEMPO_AGOTADO` y trae `cierre`. La partida devuelta es la recibida más **exactamente un evento**, el de cierre, con `en = venceEn`. No aparece ningún evento de la acción rechazada. La partida devuelta es idéntica a `sincronizar(p, ahora).partida`, y la vista del resultado es igual a `vista(resultado.partida, ahora)` (V-5). Una segunda acción posterior da `PARTIDA_TERMINADA` y vuelve al caso de NU-13 (identidad) | Unitaria |
| NU-19 | **`sincronizar`, tramo por tramo (V-3 y V-4).** (a) Antes del vencimiento: con la partida en curso y `t = iniciadaEn` o `t = venceEn − 1 ms`, y con la partida no iniciada y cualquier `t`, devuelve la partida idéntica (comparación profunda) y sin `cierre`. (b) Al vencer: una llamada con `t = venceEn − 1 ms` (no cambia nada) seguida de otra con `t = venceEn` agrega en la segunda **exactamente un** evento, el cierre, con `secuencia` = última + 1 y `en = venceEn`, e informa `cierre`. (c) Ya terminada: sobre el resultado de (b), llamadas con `t = venceEn`, `venceEn + 1 ms` y `venceEn + 1 h` devuelven la partida idéntica y sin `cierre`. Una partida terminada por regla antes de `venceEn` y sincronizada después tampoco cambia: no recibe un cierre por tiempo. (d) El cierre materializado en `venceEn`, en `venceEn + 1 ms`, en `venceEn + 1 h` o dentro de `aplicar` es el mismo evento en los cuatro casos (misma `secuencia`, `en` y datos) | Unitaria |
| NU-20 | **Propiedad, vista y aplicar coherentes:** con la disciplina de prueba, 1.000 secuencias aleatorias de acciones y momentos (antes, en y después de `venceEn`). En cada paso se cumplen V-1, V-2 y V-5: `vista` nunca cambia su entrada, coincide con la vista de la partida sincronizada, y la vista que devuelve `aplicar` coincide con `vista` sobre su partida | Propiedades |
| NU-21 | **Reconstruir y vencimiento:** reconstruir una lista sin cierre cuyo tiempo ya pasó da una partida en curso (no inventa el cierre); `sincronizar` sobre ella da lo mismo que sincronizar la partida original | Integración |
| NU-22 | **Finalizadora y fin consecutivos** (disciplina de prueba): (a) un fin por regla con un hueco de `secuencia` respecto de la acción da `CIERRE_INVALIDO`; (b) con `en` distinto, `CIERRE_INVALIDO`; (c) sin acción inmediata antes, `CIERRE_INVALIDO`; (d) una acción finalizadora sin fin a continuación, o seguida de otra acción, da `CIERRE_FALTANTE`; (e) un fin por regla tras una acción que no finaliza da `MOTIVO_FIN_INCORRECTO`; (f) un cierre por tiempo justo después de una finalizadora da `CIERRE_INVALIDO` | Inconsistencia |
| NU-23 | **Coherencia del contexto:** `crearPartida` y `reconstruir` rechazan con `CONTEXTO_INCOHERENTE` un contexto desconocido, parámetros con una clave de más o de menos, o un valor distinto del oficial. Una `versionPuntuacion` incompatible con la `versionReglas` da `VERSION_DESCONOCIDA`. Un inicio con `venceEn − iniciadaEn` distinto de `duracionMs` da `INICIO_INVALIDO`. Cambiar en la cabecera `versionReglas` por otra versión registrada (con sus parámetros oficiales) da `CONTENIDO_DISTINTO`, porque entra en la huella. Cambiar un parámetro da `CONTEXTO_INCOHERENTE`, que se verifica antes. **Dos verificaciones distintas del contexto:** (1) validez: un contexto desconocido, o parámetros que no son los oficiales para el contexto declarado, dan `CONTEXTO_INCOHERENTE`; (2) correspondencia con el original: cambiar el `contexto` de la cabecera de `diaria` a `practica` (los dos válidos, con los mismos parámetros oficiales) pasa la verificación (1) y da `CONTENIDO_DISTINTO` en la de la huella. Con varias fallas a la vez, se informa la primera según el orden de §1.4 | Inconsistencia |
| NU-15 | **Huella, algoritmo y serialización:** los tres vectores FNV-1a de §1.8; el **vector de referencia** del Constructor da exactamente el texto canónico, 271 bytes y `293a79650a703ab0`; con `contexto practica`, 273 bytes y `f22bb57b2cb83da9` (cambiar solo el contexto cambia la huella); misma definición con claves en otro orden o con cualquiera de las 5 colecciones en otro orden → misma huella; la misma cadena en NFC y en NFD → misma huella; cambiar el orden de `letras`, `ordenGrilla`, `ejercicios` u `opciones` → otra huella; un decimal, `null`, un booleano, un campo faltante, un campo extra, un surrogate suelto o un duplicado de los de "Unicidad obligatoria" → `ERROR_CONTENIDO` | Unitaria |
| NU-18 | **Vectores de orden y escape:** la comparación ordena `[ñ, z, é, n, a, á, ～, 😀, Z]` como `[Z, a, n, z, á, é, ñ, ～, 😀]` (distinto del `sort()` por defecto, que pone `😀` antes que `～`); el vector de grupos de Conexiones da exactamente el texto de §1.8; el escape de cadenas con `"`, `\`, salto de línea, U+0001 y `é` coincide con la regla 5 | Unitaria |
| NU-16 | **Huella en `reconstruir`:** con la definición original → reconstruye; con una definición modificada en un campo que entra en la huella → `CONTENIDO_DISTINTO`, aunque los eventos sean válidos; con la definición original pero una cabecera cuyo `contexto` se cambió de `diaria` a `practica`, con los mismos parámetros → `CONTENIDO_DISTINTO`; recalcular solo sobre la definición actual, sin cabecera, no es posible (la operación exige la cabecera) | Integración |
| NU-17 | **Cabecera:** cabecera sin huella o con campos faltantes → `CABECERA_INVALIDA`; algoritmo o esquema de huella desconocidos → `VERSION_DESCONOCIDA`; la cabecera no cambia después de ninguna operación (`iniciar`, `aplicar`, `vista`) | Unitaria |

### 5.2. Palabra oculta (PO), en E3.2

| Id | Caso |
|---|---|
| PO-1 | Acierto en el 1.er intento y en el 6.º (finalizadora, `resuelta`) |
| PO-2 | 6 fallos: finalizadora `sin-intentos`; la vista pública no contiene el objetivo |
| PO-3 | Estados de letras con repetidas: `perro`/`pesar`, `lleno`/`llama`, letra doble contra una sola |
| PO-4 | `camion` → `camión`; al final muestra `CAMIÓN` |
| PO-5 | `ano` ≠ `año` |
| PO-6 | `LARGO_INCORRECTO`, `CARACTERES_INVALIDOS` (dígitos, espacios intermedios, emoji) |
| PO-7 | `NO_EXISTE` y `REPETIDA`: rechazadas, no consumen intento (P-1, P-2) |
| PO-8 | Forma con pronombres pegados del largo correcto: aceptada (D11) |
| PO-9 | `cortes` y `cortés`: un solo intento |
| PO-10 | Entrada con mayúsculas, espacios en los bordes y tildes combinadas |
| PO-11 | El teclado no retrocede de *correcta* a *ausente* |
| PO-12 | Objetivo vacío o de 3 letras: `ERROR_CONTENIDO` |
| PO-13 | Clasificación: cada caso de la fila Palabra oculta de §1.5 da el tipo indicado |
| PO-14 | **Replay y coherencia específica:** reconstruir partidas resueltas, sin intentos y por tiempo da el mismo estado; un intento inventado que las reglas habrían rechazado da `EVENTO_NO_VALIDO`; un `sin-intentos` tras 5 intentos da `MOTIVO_FIN_INCORRECTO`; el intento que resuelve y su fin son consecutivos y tienen el mismo momento, y sin ese fin da `CIERRE_FALTANTE`; parámetros distintos de los oficiales (por ejemplo, 7 intentos) dan `CONTEXTO_INCOHERENTE` |
| PO-15 | **Campos de la huella:** cambiar el objetivo, su tilde o el léxico (id o huella) cambia la huella; cambiar la pista o las notas no la cambia |

### 5.3. Conexiones (CX), en E3.3

| Id | Caso |
|---|---|
| CX-1 | Resolver los 4 grupos en cualquier orden |
| CX-2 | Error: se desmarcan todas y se suma un error |
| CX-3 | **Tras el 4.º error la partida sigue; el 5.º la termina** (`sin-vidas`) (P-4) |
| CX-4 | Desmarcar antes de la 4.ª; tocar la misma palabra 4 veces nunca confirma |
| CX-5 | `YA_RESUELTA` |
| CX-6 | Repetir un grupo fallado: rechazada `GRUPO_REPETIDO`, sin sumar error, quedan 3 marcadas (P-3) |
| CX-7 | La 4.ª selección en `venceEn − 1 ms` y en `venceEn` |
| CX-8 | Doble toque con la misma `secuencia`: se aplica uno |
| CX-9 | Al terminar sin completar no se revelan categorías (P-5) |
| CX-10 | Orden de grilla igual para dos jugadores con el mismo contenido (P-6) |
| CX-11 | Contenido con 15 palabras, palabras repetidas o niveles inválidos: `ERROR_CONTENIDO` |
| CX-12 | El último grupo no se resuelve solo (P-7) |
| CX-13 | Clasificación: cada caso de la fila Conexiones de §1.5 da el tipo indicado |
| CX-14 | **Replay y coherencia específica:** partidas completas, sin vidas y por tiempo; un grupo "resuelto" que no es una categoría da `EVENTO_NO_VALIDO`; `sin-vidas` con 4 errores da `MOTIVO_FIN_INCORRECTO`; el 5.º error y su fin son consecutivos y del mismo momento, y sin ese fin da `CIERRE_FALTANTE`; `erroresPermitidos` distinto de 4 da `CONTEXTO_INCOHERENTE` |
| CX-15 | **Campos de la huella:** cambiar una palabra de grupo, un nivel o el orden de grilla cambia la huella; cambiar el nombre visible de una categoría no la cambia; las palabras de un grupo en otro orden dan la misma |

### 5.4. Constructor (CO), en E3.4

| Id | Caso |
|---|---|
| CO-1 | Cada código, en el orden de §2.3 |
| CO-2 | `FUERA_DE_LISTA`: rechazada, 0 puntos, sin penalidad, no figura en encontradas |
| CO-3 | Forma con pronombres pegados formable con el panel: `FUERA_DE_LISTA` (D11) |
| CO-4 | Duplicada con y sin tilde: `YA_ENCONTRADA` |
| CO-5 | Encontrar todas: finalizadora `completa` (P-8) |
| CO-6 | La vista nunca incluye pendientes |
| CO-7 | Progreso coincide con el total ("n de 26") |
| CO-8 | 200 envíos inválidos seguidos dejan la partida idéntica (sin eventos) |
| CO-9 | Contenido inconsistente (palabra en la lista y fuera de lista a la vez; panel de 6 letras): `ERROR_CONTENIDO` |
| CO-10 | Clasificación según la fila Constructor de §1.5 |
| CO-11 | **Replay y coherencia específica:** partidas completas y por tiempo; una palabra "encontrada" que no está en la lista da `EVENTO_NO_VALIDO`; la última palabra y su fin son consecutivos y del mismo momento, y sin ese fin da `CIERRE_FALTANTE`; `largoMinimo` distinto de 4 da `CONTEXTO_INCOHERENTE` |
| CO-12 | **Campos de la huella:** cambiar la central, una letra, la lista o el conjunto fuera de lista cambia la huella; la lista en otro orden da la misma |

### 5.5. Contrarreloj (CR), en E3.5

| Id | Caso |
|---|---|
| CR-1 | Acierto: suma y avanza; fallo: no suma y avanza |
| CR-2 | `FUERA_DE_TURNO` por doble respuesta |
| CR-3 | Anagrama con mayúsculas y tildes: se normaliza |
| CR-4 | Anagrama con otras letras: rechazada, no avanza (P-9) |
| CR-5 | Agotar los ejercicios: finalizadora `sin-ejercicios` (P-12) |
| CR-6 | Respuesta en el límite de tiempo |
| CR-7 | Los 4 tipos de ejercicio en una partida |
| CR-8 | Sin ejercicios o respuesta fuera de las opciones: `ERROR_CONTENIDO` |
| CR-9 | Clasificación según la fila Contrarreloj de §1.5 |
| CR-10 | **Replay y coherencia específica:** partidas por tiempo y sin ejercicios; un acierto registrado con respuesta incorrecta da `EVENTO_NO_VALIDO`; la respuesta al último ejercicio y su fin son consecutivos y del mismo momento, y sin ese fin da `CIERRE_FALTANTE`; `duracionMs` distinta de 60.000 da `CONTEXTO_INCOHERENTE` |
| CR-11 | **Campos de la huella:** cambiar una respuesta, una opción o el orden de los ejercicios cambia la huella; cambiar un texto de ayuda no la cambia |

### 5.6. Puntuación (PU), en E3.6b, con fórmulas aprobadas

| Id | Caso |
|---|---|
| PU-1 | Extremos: 0 sin jugar; 1000 con el perfil perfecto; nunca más de 1000 |
| PU-2 | Monotonía: el asegurado nunca baja (P-13) |
| PU-3 | Abandono: dejar vencer conserva lo obtenido |
| PU-4 | Mismos eventos, mismo puntaje en partida y replay; `CACHE_DISTINTA` si el puntaje guardado no coincide |
| PU-5 | Cambiar `versionPuntuacion` no cambia partidas viejas |
| PU-6 | Simulador: los 5 perfiles quedan en un orden lógico |
| PU-7 | Solo los resultados de tipo 3 y 4 puntuables suben el asegurado |

### 5.7. Jornada (JO), en E3.7, e integración (IN), en E3.8

| Id | Caso |
|---|---|
| JO-1 | Total = suma de las 4; no iniciadas valen 0 |
| JO-2 | Iniciar después del cierre UTC: rechazada |
| JO-3 | Partida que cruza el cierre cuenta para el día en que empezó (P-21) |
| JO-4 | Orden obligatorio Palabra oculta → Conexiones → Constructor → Contrarreloj: iniciar una disciplina con la anterior sin terminar da `FUERA_DE_ORDEN`; con la anterior terminada por tiempo, se puede, incluso si su cierre todavía no estaba guardado (la jornada sincroniza antes de decidir) (P-22) |
| JO-5 | Si la 1.ª cruza el cierre, la 2.ª ya no se puede iniciar ese día |
| IN-1 | Las 4 disciplinas con el contenido real del 04/01: partidas completas simuladas |
| IN-2 | El adaptador rechaza contenido no aprobado en contexto diario |
| IN-3 | Normalización idéntica entre motor y validador editorial |
| IN-4 | Pruebas del motor en Linux y Windows (GitHub Actions) |
| IN-5 | **Replay de las 4 disciplinas de nuevo**, ahora a través de la fachada, con el contenido real y la puntuación aprobada: mismo estado y mismo puntaje |

**Para después de E3:** servidor real (E6), celulares reales (E4) y carga.

---

## 6. Decisiones y riesgos

### 6.1. Ya aprobadas antes de E2 (no las toco)

- Las 4 disciplinas con sus mecánicas del brief; tiempos 90/90/60/60 como parámetros.
- Cronómetro sin pausa ni reinicio; desconexión sin recuperar tiempo y sin sanción.
- Conexiones sin botón de confirmar; Constructor con mínimo 4 letras, central obligatoria, letras repetibles, sin revelar pendientes; Palabra oculta sin revelar al fallar, ñ distinta, tildes opcionales.
- D1, D2, D3 y D9 a D12.
- Máximo de 1000 por disciplina; los errores no descuentan lo obtenido.

### 6.2. Registro de decisiones de producto

| Id | Pregunta | Estado | Decisión o recomendación |
|---|---|---|---|
| P-1 | Palabra oculta: ¿una inexistente consume intento? | **Aprobada** | No |
| P-2 | Palabra oculta: ¿una repetida consume intento? | **Aprobada** | No |
| P-3 | Conexiones: ¿repetir un grupo fallado cuesta una vida? | **Aprobada** | No; se rechaza |
| P-4 | Conexiones: ¿cuándo termina por errores? | **Aprobada (corregida)** | Cuatro errores permitidos; termina al **quinto** |
| P-5 | Conexiones: ¿se revelan las categorías al terminar? | **Aprobada** | No, en competitivo |
| P-6 | Conexiones: ¿grilla igual para todos? | **Aprobada** | Sí, orden fijo |
| P-7 | Conexiones: ¿el último grupo se resuelve solo? | **Aprobada** | No |
| P-8 | Constructor: ¿termina al encontrar todas? | **Aprobada** | Sí |
| P-9 | Contrarreloj: anagrama con otras letras | **Aprobada** | Se rechaza sin avanzar |
| P-10 | Palabra oculta: ¿puntuación parcial al fallar? | Pendiente | Simulador (E3.6a) |
| P-11 | Contrarreloj: ¿anagramas alternativos raros? | **Aprobada** | Solo la respuesta editorial |
| P-12 | Contrarreloj: ¿termina sin ejercicios? | **Aprobada** | Sí; el contenido garantiza el mínimo |
| P-13 | Puntaje que no baja y se acredita de forma progresiva | **Aprobada como principio** | El mecanismo de velocidad no está cerrado (va con P-16) |
| P-14 | Constructor: velocidad al 15 % o al 40 % | Pendiente | Simulador |
| P-15 | ¿La diaria se normaliza por dificultad? | **Aprobada** | No se normaliza |
| P-16 | Definición de "velocidad" en cada disciplina | Pendiente | Simulador |
| P-17 | Fórmula de Conexiones | Pendiente | Simulador |
| P-18 | Constructor: "complejidad" | **Aprobada** | Solo la longitud |
| P-19 | Contrarreloj: puntos por ejercicio y techo | Pendiente | Calibrar en E4 |
| P-20 | Tolerancia de red en el vencimiento | Pendiente | Backend (E6) |
| P-21 | Partida que cruza el cierre UTC | **Aprobada** | Cuenta para el día en que empezó |
| P-22 | Orden de juego de las 4 | **Aprobada** | Obligatorio: Palabra oculta, Conexiones, Constructor, Contrarreloj |
| **P-23** | **¿Qué pasa si se descubre un error en una disciplina después de publicar la diaria?** (por ejemplo, un grupo de Conexiones con dos soluciones o una palabra oculta mal cargada) | **Pendiente (nueva)** | **No bloquea E3. Bloquea el lanzamiento de una diaria competitiva** (con ranking). Opciones a decidir entonces: anular la disciplina para todos y que el día se compute sobre las otras tres; corregir y recalcular con replay; o mantener los resultados y solo corregir el Archivo. Lo único que el motor prepara desde ya es la huella guardada en la cabecera (R-14, §1.8), para saber con qué definición jugó cada uno |

### 6.3. Recomendaciones técnicas

| Id | Recomendación | Estado |
|---|---|---|
| R-1 a R-7 | Principios de §1.1, con las precisiones de R-2 (verificación de coherencia) y R-4 (limitación del prototipo) | Aprobadas como orientación |
| R-8 | El Constructor usa el conjunto "existe fuera de lista" precalculado con el contenido | Confirmada |
| R-9 | Puntos enteros, redondeo hacia abajo en cada evento | Aprobada como orientación |
| R-10 | Límite de tiempo exclusivo | Aprobada como orientación |
| R-11 | `normalizar` pasa al motor; el validador la importa | Aprobada como orientación |
| R-12 | Léxico de Palabra oculta para el navegador: 4 a 7 letras, ~160 KB comprimido, fuera de git, con aviso MPL. Licencia según §1.6; **no es certificación legal** | Aprobada como orientación |
| R-13 | Los rechazos no se guardan como eventos. La lista de eventos tiene solo inicio, acciones aceptadas y fin. Un rechazo sin cierre por tiempo deja la partida idéntica; con cierre por tiempo, solo se agrega el evento de cierre (§1.5) | **Aprobada** |
| R-14 | Huella FNV-1a de 64 bits de la definición, guardada en la cabecera y comparada por `reconstruir` (§1.8). Detecta reconstrucciones con otra definición. Puede tener colisiones y no es antifraude | **Aprobada** (especificación completa en esta versión) |

### 6.4. Riesgos

| # | Riesgo | Mitigación |
|---|---|---|
| 1 | Cerrar fórmulas a ciegas | Simulador antes de decidir (E3.6a); `versionPuntuacion` |
| 2 | En el prototipo el reloj, las respuestas y los eventos guardados son manipulables | Aceptado: no hay ranking en E4-E5 (§1.7). El motor ya está listo para ser autoridad en el servidor |
| 3 | Teclados de celular con tildes combinadas o comillas raras | Normalización Unicode (NFD) ya en uso; PO-10 |
| 4 | Error de contenido descubierto después de publicar | El motor verifica el contenido al crear la partida y guarda su huella en la cabecera (R-14). La regla de operación es **P-23**, que se decide antes de la diaria competitiva |
| 5 | Eventos manipulados en el almacenamiento local | `reconstruir` verifica coherencia genérica (NU-10) y específica (PO-14, CX-14, CO-11, CR-10). Límite: no detecta eventos inventados que sean coherentes; eso solo lo resuelve el servidor |
| 6 | La lista de eventos crece | Unas pocas decenas por partida (adivinando: ~40 en el Constructor contando solo aceptadas y selecciones de Conexiones); irrelevante |
| 7 | El orden obligatorio (P-22) hace que un jugador que abandona una disciplina a mitad quede trabado hasta que venza | Como mucho 90 s, porque la partida vence sola. La interfaz debe mostrar que la siguiente se habilita al terminar el tiempo (para E4) |
| 8 | Forzar una abstracción común a disciplinas muy distintas | El núcleo comparte solo ciclo de vida, tiempo, eventos, tipos de resultado y coherencia genérica |
| 9 | Licencia mal interpretada | §1.6: documentada, con revisión legal antes de lo público |

---

## 7. Plan de implementación (E3, cuando lo autorices)

**Entregas separadas.** Cada entrega es un commit (o un grupo chico de commits) con sus pruebas, en verde en Linux y Windows, y con su informe. **Al terminar una entrega me detengo y espero tu autorización explícita para la siguiente.** No encadeno entregas aunque sean independientes.

| Entrega | Objetivo | Archivos | Aceptación | Depende de |
|---|---|---|---|---|
| **E3.1 Núcleo genérico** | Ciclo de vida, tiempo, secuencia, cuatro tipos de resultado, cabecera, eventos, replay y **coherencia genérica**, `sincronizar` y `vista` según el contrato de §1.4; módulo **`contenido/huella`** completo (serialización canónica, comparación de cadenas, FNV-1a y esquema 1, §1.8, con sus vectores de referencia); `normalizar` pasa al motor (R-11). Se prueba con una disciplina de prueba que solo existe en las pruebas. **No incluye ninguna de las 4 disciplinas ni `contenido/adaptador`** | `packages/engine/src/{nucleo,texto,lexico}`, `packages/engine/src/contenido/huella/`, pruebas del núcleo y de la huella, `tools/content/validator.ts` (solo el import de `normalizar`) | NU-1 a NU-11 y NU-13 a NU-23 en verde. **Las 51 pruebas de E1 conservan su resultado real en cada entorno:** en GitHub Actions (Linux y Windows) y en tu Windows, donde no está `data/dicc.tsv`, **49 aprobadas, 2 omitidas y 0 fallas**. Las 2 omitidas son las de integración por línea de comandos, que necesitan el diccionario local. En un entorno con `data/dicc.tsv`, 51 aprobadas. Ninguna prueba puede cambiar de estado: ni de aprobada a omitida o fallida, ni de omitida a fallida. El informe de la entrega muestra las tres cifras, antes y después | Tu autorización de E3.1 |
| **E3.2 Palabra oculta** | Reglas, validación, vista, clasificación de resultados y **replay con coherencia específica** | `disciplinas/palabra-oculta/` | PO-1 a PO-15 | E3.1 |
| **E3.3 Conexiones** | Ídem, más orden de grilla | `disciplinas/conexiones/` | CX-1 a CX-15 | E3.1 |
| **E3.4 Constructor** | Ídem; conjunto fuera de lista (R-8) agregado al formato de contenido | `disciplinas/constructor/`, `content/schema/types.ts`, validador | CO-1 a CO-12; la muestra del 04/01 sigue validando | E3.1 |
| **E3.5 Contrarreloj** | Ídem | `disciplinas/contrarreloj/` | CR-1 a CR-11 | E3.1 |
| **E3.6a Métricas y simulador** | Hechos medibles y simulador de 5 perfiles con alternativas | `metricas/`, `tools/simulador/` | Informe con tablas por alternativa, **sin fórmula elegida** | E3.2 a E3.5 |
| **E3.6b Puntuación** | Fórmulas que elijas, versionadas | `puntuacion/` | PU-1 a PU-7 y NU-12 | E3.6a + P-10, P-14, P-16, P-17 |
| **E3.7 Jornada** | Agregado de 4 partidas, cierre UTC, orden obligatorio | `jornada/` | JO-1 a JO-5 | E3.6b |
| **E3.8 Integración** | Adaptador de contenido editorial, fachada pública, partidas completas con contenido real y **replay de las 4 disciplinas otra vez** | `contenido/adaptador/`, `index.ts` | IN-1 a IN-5; documento de la API del motor | E3.7 |

Notas:
- E3.1 incluye `contenido/huella` porque `crearPartida` y `reconstruir` la necesitan. El esquema 1 describe la forma de los datos de las 4 disciplinas, no sus reglas, y se prueba con los vectores de §1.8. El adaptador editorial queda para E3.8.
- E3.1 no prueba ninguna disciplina real. El replay de cada disciplina se prueba en su propia entrega y se vuelve a probar, junto, en E3.8 (IN-5).
- E3.2 a E3.5 dependen solo de E3.1, pero se hacen y se revisan de a una.
- P-19 (Contrarreloj) se calibra en E4: E3.6b usa un valor provisorio declarado como tal.
- Ninguna entrega agrega dependencias, servicios ni funcionalidades fuera de lo aprobado.

---

## 8. Qué necesito para la aprobación final

1. Que apruebes esta v0.6 como diseño final de E2. Lo nuevo respecto de la v0.5:
   - V-3 en tres tramos y NU-19 reescrita.
   - `contexto` en el esquema 1, con el vector de referencia nuevo y NU-15, NU-16 y NU-23 actualizadas.
2. Después, y solo si lo autorizás: subir el documento a `docs/e2-diseno-motor.md` con un commit que solo lo agregue.
3. Por separado: autorización de **E3.1**. Nada de lo anterior la implica.
