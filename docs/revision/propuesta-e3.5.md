# Propuesta técnica de E3.5: Contrarreloj

**Fecha:** 2026-12-23 · **Revisión 5** · **Base:** `8393fdd` (E3.4 aprobada el 2026-12-23: Windows 153 / 151 / 2 / 0) · **Estado:** decisiones aprobadas; implementación **no autorizada**. No incluye código ni commits, y no modifica documentos aprobados.

**Cambios respecto de la revisión 4:**
- **Garantías atribuidas solo a E1:** revisé todo el documento. Hay tres lugares corregidos.
  - §2.3, «Pasar sin responder»: ahora atribuye al motor la garantía de que las letras sin cambios no son la respuesta.
  - §8.2 DCR-7, en el planteo del problema: dice lo mismo, sin cambiar la decisión.
  - §8.2 DCR-4, en las consecuencias para el contenido: las opciones repetidas las rechazan E1 (exactas) y el motor (en NFC).
  - El resto de las menciones a E1 son correctas: son reglas que el motor no verifica a propósito, o la correspondencia K-2.
- **CR-27:** distingue una respuesta válida que no es la última (el índice sube en uno), la última (la partida termina y `actual` pasa a `null`) y una rechazada (no cambia el índice).
- **CR-8 y §2.2:** casos de contenido mal formado. En todos, `crearPartida` da `ERROR_CONTENIDO` sin lanzar excepciones. §2.2 precisa qué tipos revisa `verificarContenido` (solo los que necesita leer) y cuáles quedan para la huella.
- **Conteos sin cambios:** 180 / 0 / 0 con diccionario y 178 / 2 / 0 sin él. Los casos nuevos van dentro de CR-8 y CR-27.

**Cambios de la revisión 4 respecto de la revisión 3:**
- **DCR-9 aprobada por Mariano el 2026-12-23:** el ejercicio actual de la vista es `null` antes de iniciar, al terminar y con la partida vencida sin sincronizar. Queda en §2.5 (tabla de estados y tipos explícitos), §8.1 y §11.
- **CR-27 nueva**: cubre los cuatro estados de DCR-9 y prueba que el primer ejercicio no se puede consultar antes de iniciar. Los conteos esperados pasan a **180 / 0 / 0** con diccionario y **178 / 2 / 0** sin él.
- §3 aclara que `EstadoContrarreloj.actual` (interno) es siempre `number`: no es el mismo campo que el de la vista.
- Se quitó el párrafo de la revisión 3 que pedía el visto bueno: ya está dado.

**Cambios de la revisión 3 respecto de la revisión 2:**
- **Decisiones aprobadas por Mariano el 2026-12-23:** DCR-3 A, DCR-4 A′, DCR-5 A, DCR-6 A, DCR-7 A, DCR-8 A (invariante y guarda defensiva), K-1 A y K-2 A. Las secciones 2, 8 y 11 quedan redactadas con esas decisiones, sin alternativas nuevas.
- **CR-1** cubre `OPCION_INVALIDA` con un texto que no coincide con ninguna opción.
- **CR-25** distingue lo que se expone al jugador de la representación interna.
- **CR-26** queda precisada.
- **§9** cambió de título y tiene la tabla de contratos completa, sin contratos sin prueba.
- **§10** está corregida y ya no tiene pruebas mal asignadas.
- **Verificación de cuatro puntos** (2026-12-23): ver «Revisión de cuatro puntos» al final de §9.
- **Regla nueva de contenido válido** (autorizada el 2026-12-23): un anagrama sin desordenar da `ERROR_CONTENIDO` en el motor (§2.2). Se prueba dentro de CR-8 y los conteos no cambian. La enmienda va en `docs/e2-enmiendas-e3.5.md`. CR-23 ahora describe los rechazos del núcleo que §10 ya le atribuía.

**Cambios de la revisión 2 respecto de la revisión 1:**
- DCR-1 y DCR-2 ya están decididas (§8.1).
- DCR-3 a DCR-7 se desarrollan completas (§8.2).
- Agregué DCR-8, la garantía técnica de DCR-2, y la aprobación de K-1 y K-2 (§8.3).
- Agregué la revisión de CR-1 a CR-24 contra E2, las enmiendas, E1 y las decisiones (§9) y el inventario de casos límite (§10).
- Agregué dos pruebas: CR-25 (no se filtra nada al terminar) y CR-26 (la guarda de DCR-8).
- DCR-8 está reescrita con tu aclaración, y K-1 y K-2 tienen sus alternativas y consecuencias desarrolladas (§8.3).

**Referencias:**
- E2 v0.6: §1.5, §1.8, §2.4 y §5.5.
- Enmiendas de E3.1 a E3.4.
- E1: `content/schema/types.ts`, `tools/content/validator.ts`, `content/config.json` y la muestra `content/dias/2027-01-04/contrarreloj.json`.

## 0. Resumen

Contrarreloj encaja en el núcleo sin cambios. Es la única disciplina en la que el jugador **no puede volver atrás**: cada respuesta válida, acierto o fallo, avanza al ejercicio siguiente. La lógica es simple. Los riesgos están en otro lado:

1. **El formato de E1 no coincide con el esquema 1** (K-2). En E1 cada tipo de ejercicio tiene campos propios; el esquema usa `enunciado` para todos. La traducción le corresponde al adaptador de E3.8, igual que en Constructor.
2. **La parte de CR-11 sobre el texto de ayuda no se puede probar en el motor** (K-1), porque el esquema 1 rechaza ese campo.
3. **La muestra tiene exactamente 20 ejercicios**, el mínimo de P-12. Un jugador rápido puede terminarlos antes de los 60 s (K-3).

Todas las decisiones están aprobadas: DCR-1 a DCR-9, K-1 y K-2 (§8 y §11). Falta tu autorización para implementar.

## 1. Diagnóstico de la arquitectura actual

**Lo que se reutiliza sin cambios** (seguro, lo inspeccioné en `8393fdd`):

| Pieza | Qué aporta |
|---|---|
| Núcleo | Ciclo de vida, `secuencia`, tiempo, los cuatro tipos de resultado, replay con `evaluar`, `CIERRE_FALTANTE`, `CONTEXTO_INCOHERENTE`, `CONTENIDO_DISTINTO` y `CACHE_DISTINTA` |
| `ESQUEMA_1.contrarreloj` | Existe desde E3.1: `parametros {duracionMs}` y `contenido {ejercicios: lista de {tipo, enunciado, opciones: lista, respuesta, dificultad}}`. Los ejercicios son una **lista**, así que el orden cuenta en la huella. Un campo extra da `ERROR_CONTENIDO` |
| `texto/normalizar` | Para el anagrama: minúsculas, sin tildes ni diéresis, y la ñ como letra distinta |
| Patrón de E3.3 y E3.4 | `codigos / validacion / reglas / vista / index`, `parametrosOficiales`, pruebas de visibilidad por claves y estado serializable en JSON (listas, no `Set`) |

**En qué se diferencia de las otras tres disciplinas:**
- **Avance obligatorio.** El fallo no es un rechazo: es una acción aceptada sin puntos, de tipo 2, que avanza. En Constructor, en cambio, todo lo que no puntúa es un rechazo.
- **Dos clases de respuesta.** El anagrama se responde con texto libre que se normaliza. Las preguntas con opciones se comparan por texto exacto en NFC (DCR-4).
- **Fin por agotar el contenido** (`sin-ejercicios`, P-12). Es la única disciplina con este motivo de fin.
- **No usa léxico.** Solo vale la respuesta editorial (P-11).

## 2. Reglas y decisiones técnicas

### 2.1. Representación (esquema 1, sin cambios)

```ts
interface Ejercicio {
  tipo: "anagrama" | "intrusa" | "definicion" | "asociacion";
  enunciado: string;      // lo que se muestra
  opciones: string[];     // vacía en el anagrama; en el resto, las opciones en el orden en que se muestran
  respuesta: string;
  dificultad: number;     // entero; el motor no lo usa (queda para métricas y puntuación)
}
// parametros: { duracionMs: 60000 } en "diaria" y en "practica"
```

**Correspondencia con E1** (K-2, aprobada). La hace el adaptador de E3.8; E1 no se modifica:

| Tipo E1 | `enunciado` | `opciones` | Lo que no llega al motor |
|---|---|---|---|
| `anagrama` | `letras` (por ejemplo `JANARAN`) | `[]` | — |
| `intrusa` | `""`. La consigna la pone la interfaz (DCR-3) | `opciones` | `explicacion` (K-1) |
| `definicion` | `definicion` | `opciones` | — |
| `asociacion` | `pista` | `opciones` | — |

### 2.2. Contenido válido (`verificarContenido`)

Si falla alguna de estas condiciones, la partida no se crea y se devuelve `ERROR_CONTENIDO`:

- Hay al menos 1 ejercicio. Con 0 es error, como pide E2 §2.4.
- `tipo` es uno de los cuatro tipos.
- **Anagrama:**
  - `opciones` está vacía.
  - `enunciado` y `respuesta` no están vacíos.
  - Una vez normalizados, los dos tienen exactamente las mismas letras con las mismas cantidades. Si no, el ejercicio no se podría resolver.
  - **Una vez normalizados, `enunciado` y `respuesta` no son iguales: el anagrama está desordenado** (autorizado por Mariano el 2026-12-23, **solo como documentación**: se programa dentro de E3.5, en `disciplinas/contrarreloj/validacion.ts`, cuando se autorice la etapa completa). Si son iguales, da `ERROR_CONTENIDO`. Se usa la misma normalización con la que el motor compara la respuesta (`normalizar`). Así, que reenviar las letras sin cambios dé `FALLO` (DCR-7) ya no depende de E1. E1 conserva su regla equivalente (`validator.ts:279`) y no se modifica.
- **Los otros tres tipos:**
  - Hay al menos 2 opciones (DCR-5), y ninguna se repite al compararlas en NFC (DCR-4).
  - La `respuesta` es una de las opciones, comparada en NFC.
  - En `definicion` y `asociacion`, el `enunciado` no está vacío. En `intrusa`, el `enunciado` es exactamente `""` (DCR-3).

**Lo que el motor no verifica,** porque es editorial y ya lo hace E1 (que el anagrama esté desordenado ya no figura acá: ahora lo verifican E1 y el motor):
- que haya al menos 3 opciones;
- que no haya otra solución frecuente;
- que la dificultad no baje;
- que haya al menos 20 ejercicios.

Es el mismo criterio que en Constructor: el motor exige solo lo necesario para que la partida se pueda jugar.

**Qué capa valida qué** (verificado en el código, `8393fdd`). `crearPartida` (`nucleo/nucleo.ts:106-116`) llama primero a `verificarContenido` de la disciplina y después a `calcularHuella`. Las dos devuelven `ERROR_CONTENIDO`; lo que cambia es el `motivo`.

| Regla | Capa | Dónde |
|---|---|---|
| Forma mínima que la disciplina necesita leer: `contenido` objeto, `ejercicios` lista, cada ejercicio objeto, `tipo`, `enunciado` y `respuesta` cadenas, `opciones` lista de cadenas | **`verificarContenido`**, como guardas antes de aplicar sus reglas | `disciplinas/contrarreloj/validacion.ts` (nuevo). Devuelve un motivo que nombra el campo y la posición, por ejemplo «el ejercicio 3 no tiene `respuesta` de tipo cadena». No lanza excepciones |
| Tipos del resto de los campos (`dificultad` entera segura) | **Huella** (esquema 1) | `ESQUEMA_1.contrarreloj` (`contenido/huella/esquema1.ts:94`) declara `dificultad: entero`. `canonizar` (`canonico.ts:50-52`) lanza `ErrorContenido` («se esperaba entero seguro…») y `crearPartida` la convierte en `ERROR_CONTENIDO` (`nucleo.ts:114-116`) |
| Campos faltantes o no previstos (`explicacion`, K-1) | **Huella** | `canonico.ts`, caso `objeto` («campo no previsto en el esquema») |
| Estructura de juego: cantidad de ejercicios, tipos, opciones, anagrama (mismas letras y desordenado), enunciados | **`verificarContenido`** | `disciplinas/contrarreloj/validacion.ts` (nuevo) |

Por eso §10 tiene razón en que la `dificultad` no entera la rechaza la huella. **`verificarContenido` no la valida y no la va a validar**, para no duplicar el esquema. Como corre antes que la huella, tiene que tolerar cualquier entrada mal formada sin lanzar excepciones, igual que `verificarContenido` de Constructor (`disciplinas/constructor/validacion.ts`, «Tolera entradas mal formadas»). Para eso revisa el tipo **solo de los campos que lee**, antes de usarlos, y nada más. Un campo que no lee (`dificultad`) o un campo de más los rechaza después la huella. Los dos caminos terminan en `ERROR_CONTENIDO`, nunca en una excepción. El motor no exige una dificultad mínima: 0 y los negativos son enteros válidos, y el rango es editorial.

### 2.3. Acción y orden de verificación

La acción es exactamente `{ indice: entero, respuesta: cadena }`.

| Orden | Condición | Código | Tipo |
|---|---|---|---|
| 0 | La acción está mal formada | `ACCION_INVALIDA` | Rechazada |
| 1 | `indice` ≠ ejercicio actual, o no hay ejercicio actual (guarda defensiva de DCR-8) | `FUERA_DE_TURNO` | Rechazada |
| 2a | Con opciones: `respuesta` no coincide en NFC con ninguna de las opciones (DCR-4) | `OPCION_INVALIDA` | Rechazada: no avanza, no suma y no genera evento |
| 2b | Anagrama: `normalizar(respuesta.trim())` no tiene las mismas letras que el enunciado. Incluye el vacío, los espacios y una letra de más o de menos | `LETRAS_INCORRECTAS` (P-9) | Rechazada, no avanza |
| 3 | La respuesta es correcta | `ACIERTO` | Aceptada con puntos, avanza. En el último ejercicio es finalizadora `sin-ejercicios`, puntuable |
| 4 | La respuesta es incorrecta | `FALLO` | Aceptada sin puntos, avanza. En el último ejercicio es finalizadora `sin-ejercicios`, no puntuable |

**Una sola normalización.** El anagrama usa en todos los casos `normalizar` de `texto/index.ts`, la misma función que usa E1 (R-11). Se usa en tres lugares:
1. en `verificarContenido`, para comprobar que `enunciado` y `respuesta` tienen las mismas letras con las mismas cantidades;
2. en `verificarContenido`, para comprobar que no son iguales, es decir, que el anagrama está desordenado;
3. en `evaluar`, para `LETRAS_INCORRECTAS` y para comparar la respuesta del jugador (`normalizar(respuesta.trim())`) con la respuesta editorial.

`normalizar` conserva la ñ como letra distinta de la n, también cuando llega en NFD. Lo prueban `texto.test.ts` («normalizar conserva la ñ escrita en NFD») y CR-8 y CR-13. `NARANJA` y `Naránja` se normalizan a `naranja`, así que frente a `naranja` dan `ERROR_CONTENIDO` (CR-8).

**Cómo se decide si es correcta:**
- **Con opciones (DCR-4):** se compara `respuesta.normalize("NFC") === respuestaEditorial.normalize("NFC")`. Las mayúsculas, las tildes y los espacios importan; solo se iguala la codificación.
- **Anagrama:** se compara `normalizar(respuesta.trim())` con `normalizar(respuestaEditorial)`. Otra palabra que existe con las mismas letras es `FALLO`, porque solo vale la respuesta editorial (P-11). En la comparación, la ñ cuenta como distinta de la n: si la respuesta es `araña`, escribir `arana` da `LETRAS_INCORRECTAS`.

**Pasar sin responder (DCR-7):** no existe una acción de pasar. Se avanza con un fallo: tocando una opción incorrecta o reenviando las letras del anagrama sin cambios. Que las letras sin cambios no sean la respuesta **lo garantiza el propio motor**: `verificarContenido` rechaza con `ERROR_CONTENIDO` un anagrama cuyo `enunciado` y `respuesta` son iguales tras normalizar (§2.2, CR-8). Así, ninguna partida con un anagrama sin desordenar llega a crearse. E1 aplica la misma regla en el validador editorial, pero el motor no depende de eso.

**Guarda defensiva (DCR-8):** si la partida está en curso y no hay ejercicio actual, cualquier acción bien formada da `FUERA_DE_TURNO` y la partida no cambia. Solo puede pasar con una partida manipulada.

### 2.4. Fin de la partida

| Motivo | Cuándo | Puntuable |
|---|---|---|
| `sin-ejercicios` | Se responde el último ejercicio. La respuesta y el fin son consecutivos y tienen el mismo `en` (P-12) | Solo si acertó |
| `tiempo` | `venceEn = inicio + 60000`. Lo cierra el núcleo | — |

**Invariante de integridad (DCR-8):** en curso ⇒ `actual < ejercicios.length`. El motor no extiende la duración ni repite o inventa ejercicios.

### 2.5. Vista (DCR-1 y DCR-6)

| Campo | Pública | Completa |
|---|---|---|
| `actual`: `{ indice, tipo, enunciado, opciones }` del ejercicio actual **solo con la partida en curso**; `null` en los demás estados (DCR-9, tabla siguiente) | ✓ | ✓ |
| `aciertos`, `fallos`, `total` | ✓ | ✓ |
| `respuestas` (las de todos los ejercicios) | **nunca** | ✓ |

**El ejercicio actual según el estado de la partida (DCR-9, aprobada por Mariano el 2026-12-23):**

| Estado | `ciclo` que recibe `proyectar` | `actual` en la vista |
|---|---|---|
| No iniciada | `no-iniciada` | `null`. El jugador no puede leer el primer ejercicio antes de que arranque el reloj |
| En curso | `en-curso` | `{ indice, tipo, enunciado, opciones }`. `indice` es el del ejercicio disponible y empieza en 0 |
| Terminada por tiempo o por `sin-ejercicios` | `terminada` | `null` |
| Vencida pero no sincronizada | `terminada` | `null`. La vista proyecta el cierre **sin modificar la partida original** |

El último caso no necesita nada nuevo del núcleo. `vista` (`nucleo/nucleo.ts:159-176`) llama a `sincronizar` sobre una copia, proyecta el resultado y no se lo queda (V-2). A `proyectar` le pasa el `ciclo` ya sincronizado (`nucleo.ts:175`, firma en `nucleo/tipos.ts:130`) y marca `cierrePendiente: true`. `proyectar` de Contrarreloj decide **solo por el `ciclo` que recibe**, nunca por `estado.actual`.

**Tipos de la vista** (en `disciplinas/contrarreloj/vista.ts`):

```ts
interface EjercicioVisible {
  indice: number;                  // índice del ejercicio disponible, desde 0
  tipo: Ejercicio["tipo"];   // "anagrama" | "intrusa" | "definicion" | "asociacion"
  enunciado: string;
  opciones: readonly string[];
}
interface TableroPublico {
  actual: EjercicioVisible | null; // null salvo con ciclo "en-curso" (DCR-9)
  aciertos: number;
  fallos: number;
  total: number;
}
interface TableroCompleto extends TableroPublico {
  respuestas: readonly string[];
}
```

**El índice como `number | null`.** Quien necesite solo el índice lo lee como `actual?.indice ?? null`, que es `number | null`. Es `null` exactamente en los mismos estados que `actual`. No se agrega otro campo, para que la vista tenga una sola fuente de verdad y las claves de CR-19 no cambien.

**Nunca aparecen en la vista pública** (DCR-1, aprobada; igual en diaria y en práctica):
- la respuesta correcta del ejercicio actual, de los ya respondidos ni de ninguno al terminar la partida;
- la `explicacion` (tampoco llega al motor);
- los ejercicios siguientes;
- la `dificultad`;
- lo que respondió el jugador en ejercicios anteriores.

Lo único que se informa es si la respuesta fue correcta o incorrecta. Llega con el código del resultado (`ACIERTO` o `FALLO`) a quien respondió. En la vista solo se acumula en los contadores `aciertos` y `fallos`.

`total` es la cantidad de ejercicios (DCR-6). No revela ninguna respuesta.

**Lo que se le expone al jugador frente a la representación interna:**

| | Qué incluye | ¿Puede contener respuestas editoriales o la explicación? |
|---|---|---|
| **Lo expuesto al jugador** | `vista(p, t, "publica")`, que también es el `Resultado.vista` de cada `aplicar`, y los campos `tipo`, `codigo`, `puntuable` y `motivoFin` del resultado | **Nunca:** ni durante la partida, ni al terminar, ni después de un rechazo posterior al final. La `explicacion` tampoco, porque no llega al motor (K-1) |
| **Representación interna**, necesaria para persistencia y replay | `Resultado.partida`: cabecera, eventos y estado con los ejercicios y sus respuestas. Incluye el texto que mandó el jugador, que en un acierto coincide con la respuesta. También la vista `completa` | **Sí, y tiene que poder:** sin eso no hay replay, `reconstruir` ni huella. No es una filtración. La interfaz no la muestra. Con backend, la guarda el servidor (R-4) |

**Limitación R-4 (prototipo):** la definición completa viaja al navegador. Es una limitación aceptada.

### 2.6. Eventos, replay y huella

- **Eventos.** Generan un evento `ACIERTO` (tipo 3) y `FALLO` (tipo 2). La última respuesta es de tipo 4. Los rechazos no generan eventos.
- **Replay.** El núcleo vuelve a evaluar cada evento. Si un `ACIERTO` quedó registrado con una respuesta incorrecta, el resultado no coincide y da `EVENTO_NO_VALIDO`. Lo mismo pasa con una respuesta registrada fuera de turno.
- **Cierre.** Si falta el fin del último ejercicio, da `CIERRE_FALTANTE`. Si `duracionMs` ≠ 60000, da `CONTEXTO_INCOHERENTE`.
- **Huella.** Cambia si cambia una respuesta, una opción, el orden de las opciones, el orden de los ejercicios, un enunciado o una dificultad. Un campo de ayuda (`explicacion`) no puede estar en la definición: si está, da `ERROR_CONTENIDO`. Ver K-1.

### 2.7. Práctica y diaria

Tienen las mismas reglas y los mismos parámetros. La huella incluye el contexto, así que una partida de práctica presentada como diaria da `CONTENIDO_DISTINTO`. La visibilidad es la misma en las dos (DCR-1, aprobada).

### 2.8. Puntuación futura

- Cada `ACIERTO` es un hecho puntuable y el evento lleva el `indice` del ejercicio. A partir del `indice`, P-19 y E3.6 pueden obtener la dificultad y el tipo sin cambiar el formato.
- `FALLO` queda registrado, así que una futura penalidad, si se decide, también se puede calcular.
- `puntosAsegurados` es `null`.

## 3. Contratos previstos

```ts
// disciplinas/contrarreloj/codigos.ts
export const NOMBRE = "contrarreloj";
export const TIPOS = ["anagrama", "intrusa", "definicion", "asociacion"] as const;
export const RECHAZOS_CR = { ACCION_INVALIDA, FUERA_DE_TURNO, OPCION_INVALIDA, LETRAS_INCORRECTAS } as const;
export const HECHOS_CR = { ACIERTO, FALLO } as const;
export const MOTIVOS_CR = { SIN_EJERCICIOS: "sin-ejercicios" } as const;

// disciplinas/contrarreloj/reglas.ts
export interface EstadoContrarreloj {
  ejercicios: readonly Ejercicio[];
  actual: number;                 // interno, siempre number: 0 antes de iniciar; = ejercicios.length al terminar por sin-ejercicios.
                                  // No es el `actual` de la vista: ese es EjercicioVisible | null (§2.5, DCR-9)
  resultados: readonly boolean[]; // acierto/fallo por ejercicio respondido
}
export function crearContrarreloj(): ReglasDisciplina<EstadoContrarreloj>;
```

No se modifican `ReglasDisciplina`, el núcleo ni `ESQUEMA_1`.

## 4. Archivos

| Archivo | Acción |
|---|---|
| `docs/e2-enmiendas-e3.5.md` | Nuevo, en un commit de documentación |
| `packages/engine/src/disciplinas/contrarreloj/{index,codigos,validacion,reglas,vista}.ts` | Nuevos |
| `packages/engine/test/ayuda-cr.ts` | Nuevo. Ejercicios inventados de los 4 tipos, uno con ñ |
| `packages/engine/test/contrarreloj.test.ts` | Nuevo. CR-1 a CR-27 |
| `packages/engine/test/dependencias.test.ts` | +2 líneas: `"disciplinas/contrarreloj": ["nucleo", "texto", "contenido/huella"]` |
| `docs/revision/informe-e3.5.md` | Nuevo, se entrega al final |

No se tocan el núcleo, la huella, `texto`, `lexico`, las otras tres disciplinas, E1, `content/` ni `package.json`.

## 5. Pruebas CR y criterios de aceptación

CR-1 a CR-11 vienen de E2 §5.5, con CR-11 ajustada (K-1). CR-12 a CR-26 son nuevas.

| Id | Caso |
|---|---|
| CR-1 | **Avance, `FALLO` frente a `OPCION_INVALIDA`.** (a) Un acierto suma y avanza. (b) **Una opción existente pero incorrecta** da `FALLO`: no suma, avanza y genera un evento. (c) **Un texto que no coincide con ninguna opción** (por ejemplo `NINGUNA`), enviado con una acción bien formada, la `secuencia` correcta y el `indice` actual, da `OPCION_INVALIDA`; la partida queda idéntica (comparación completa antes y después), no se agrega ningún evento y no cambian `actual`, `aciertos` ni `fallos`. (b) y (c) se prueban sobre el mismo ejercicio, para que la única diferencia sea si el texto es una de las opciones |
| CR-2 | Si se responde dos veces el mismo `indice` (con la `secuencia` nueva), la segunda da `FUERA_DE_TURNO`. Si se repite la misma `secuencia`, da `SECUENCIA_INVALIDA` (lo resuelve el núcleo). En los dos casos, la partida queda idéntica (comparación completa antes y después), no se agrega ningún evento y no cambian `actual`, `aciertos` ni `fallos` |
| CR-3 | Un anagrama escrito con mayúsculas, tildes, espacios en los bordes o en NFD se normaliza y se acierta |
| CR-4 | Un anagrama con otras letras (de más, de menos, distintas, vacío o con espacio interno) da `LETRAS_INCORRECTAS` (P-9). En cada caso, la partida queda idéntica (comparación completa antes y después), no se agrega ningún evento y no cambian `actual`, `aciertos` ni `fallos` |
| CR-5 | Responder el último ejercicio da la finalizadora `sin-ejercicios`. Es puntuable si fue acierto y no si fue fallo (P-12) |
| CR-6 | Una respuesta en `venceEn − 1` se aplica. En `venceEn` da `TIEMPO_AGOTADO` y el cierre |
| CR-7 | Una partida con los 4 tipos de ejercicio, acertando y fallando |
| CR-8 | **Solo contenido inválido.** Da `ERROR_CONTENIDO` al crear la partida en cada regla de §2.2: 0 ejercicios; tipo desconocido; anagrama con opciones; anagrama con letras que no forman la respuesta; **anagrama sin desordenar, es decir con `enunciado` y `respuesta` iguales tras normalizar, incluidas variantes que solo difieren en mayúsculas o tildes (por ejemplo `NARANJA` o `Naránja` frente a `naranja`)**; respuesta editorial fuera de las opciones; opciones repetidas, también si solo difieren en NFC (DCR-4); 1 sola opción (DCR-5); intrusa con enunciado no vacío (DCR-3); definición o asociación sin enunciado; `dificultad` no entera (`1.5`, `"1"`, `null`); campo extra; **anagrama con `N` donde la respuesta lleva `Ñ`** (`NARAA` frente a `araña`: las letras no forman la respuesta, porque la ñ es distinta de la n). **Cada caso comprueba el `motivo`**, no solo el código, para asegurar que el rechazo viene de esa regla y no de otra (§2.2, «Qué capa valida qué»). Hay casos de control válidos: 2 opciones, `ÑARAA` frente a `araña`, y `dificultad` 0. **Contenido mal formado** (cada caso se llama dentro de `assert.doesNotThrow` y debe dar `ERROR_CONTENIDO`): `contenido` `null`; `ejercicios` que no es una lista (objeto, cadena, `null`); un ejercicio `null`; `opciones` que no es una lista (cadena, objeto, `null`) y una opción que no es cadena; `enunciado` o `respuesta` que no es cadena (número, `null`, lista); un ejercicio sin `tipo`, sin `enunciado`, sin `opciones`, sin `respuesta` o sin `dificultad`. Los que lee la disciplina los rechaza `verificarContenido` con un motivo que nombra el campo. La falta de `dificultad` la rechaza la huella («falta el campo obligatorio»). La prueba comprueba el código, que no hubo excepción y que el `motivo` nombra el campo. No prueba respuestas del jugador |
| CR-9 | La clasificación coincide con la fila Contrarreloj de §1.5 |
| CR-10 | Replay de partidas por tiempo, `sin-ejercicios` y en curso. Un `ACIERTO` alterado con una respuesta incorrecta da `EVENTO_NO_VALIDO`. Un `indice` alterado da `EVENTO_NO_VALIDO`. Sin el fin de la última respuesta da `CIERRE_FALTANTE`. `duracionMs` distinta de 60000 da `CONTEXTO_INCOHERENTE`. Una caché alterada da `CACHE_DISTINTA` |
| CR-11 | La huella cambia si cambia una respuesta, una opción, el orden de las opciones, el orden de los ejercicios, un enunciado o una dificultad. **Un texto de ayuda (`explicacion`) en la definición da `ERROR_CONTENIDO`** (K-1). Que el adaptador lo descarte se prueba en E3.8 |
| CR-12 | Anagrama alternativo: otra palabra con las mismas letras da `FALLO` (P-11) |
| CR-13 | **ñ distinta de n.** En el juego, `arana` contra `araña` da `LETRAS_INCORRECTAS`. En el contenido, ver CR-8 |
| CR-14 | **Comparación en NFC (DCR-4).** Una opción existente escrita en minúsculas, sin tilde o con un espacio de más da `OPCION_INVALIDA`; la misma opción en NFD da `ACIERTO`; si `PAPA` y `PAPÁ` son opciones distintas, cada una se distingue |
| CR-15 | **Sin acción de pasar (DCR-7).** Reenviar las letras del anagrama sin cambios da `FALLO` y avanza |
| CR-16 | `ACCION_INVALIDA`: la acción no es un objeto, falta `indice` o `respuesta`, `indice` no es entero o es negativo, `respuesta` no es una cadena, o hay campos extra. En cada caso, la partida queda idéntica (comparación completa antes y después), no se agrega ningún evento y no cambian `actual`, `aciertos` ni `fallos` |
| CR-17 | `FUERA_DE_TURNO` con un índice anterior, uno posterior y uno fuera de rango. En cada caso, la partida queda idéntica (comparación completa antes y después), no se agrega ningún evento y no cambian `actual`, `aciertos` ni `fallos` |
| CR-18 | Un ejercicio solo: la primera respuesta termina la partida |
| CR-19 | **Vista pública en cada paso** (DCR-1 y DCR-6). El tablero tiene exactamente las claves `actual`, `aciertos`, `fallos` y `total`, y `actual` tiene exactamente `{indice, tipo, enunciado, opciones}` o es `null` fuera de `en-curso` (§2.5). Se revisan todas las hojas, claves y valores. **Una respuesta editorial puede aparecer solo como uno de los textos de `actual.opciones` del ejercicio en curso:** es inevitable, porque la correcta está entre las opciones, pero nunca hay nada que indique cuál es. En ningún otro lugar aparece una respuesta editorial: ni la del anagrama en curso, ni las de los ejercicios anteriores o siguientes. Tampoco aparecen los ejercicios siguientes ni la dificultad |
| CR-20 | La vista completa incluye `respuestas`. La pública no |
| CR-21 | Práctica: mismos parámetros, misma vista y otra huella. Presentada como diaria da `CONTENIDO_DISTINTO` |
| CR-22 | **Propiedades:** 500 partidas con semilla fija y respuestas mezcladas (correctas, incorrectas, inválidas y fuera de turno). Verifica: replay igual a `aplicar`; los rechazos no cambian nada; `actual` sube de a uno; aciertos + fallos = respondidos; la vista no filtra nada. Exige al menos 10 partidas de cada final: `sin-ejercicios`, por tiempo y en curso |
| CR-23 | **Tiempo y rechazos del núcleo.** `sincronizar` cierra por tiempo, la vista vencida marca `cierrePendiente` y los resultados se conservan. Una respuesta antes de iniciar da `NO_INICIADA`, después de terminar da `PARTIDA_TERMINADA`, y con un reloj que retrocede da `TIEMPO_INVALIDO`. En los tres casos la partida queda sin cambios |
| CR-24 | **Exhaustiva:** en cada ejercicio, solo la respuesta editorial da `ACIERTO`. Toda otra opción da `FALLO` y todo otro texto con las mismas letras también da `FALLO` |
| CR-25 | **Lo expuesto al jugador no filtra nada al terminar (DCR-1; §2.5).** Se recorren **todas las hojas** (cada clave y cada valor, a cualquier profundidad) de todo lo expuesto: `vista(p, t, "publica")`, `Resultado.vista` y los campos `tipo`, `codigo`, `puntuable` y `motivoFin`. No alcanza con comprobar que falte una propiedad llamada `respuesta`. La prueba falla si aparece cualquier respuesta editorial (en su forma original o normalizada) o cualquier `explicacion` de las fuentes de prueba. Casos: (1) cierre por `sin-ejercicios`; (2) cierre por tiempo después de `sincronizar`; (3) vencida sin sincronizar (`cierrePendiente`); (4) rechazo posterior al cierre (`PARTIDA_TERMINADA`). En los cuatro, `actual` es `null`, así que no queda ninguna opción a la vista. **Lo interno**, en cambio, tiene que conservar lo necesario para el replay: la prueba comprueba que `Resultado.partida` (estado y eventos) sí guarda las respuestas y que `reconstruir` funciona con ella |
| CR-26 | **Guarda defensiva e invariante (DCR-8).** Se parte de una partida válida en curso y se altera **solo** su caché de estado para que siga en curso sin ejercicio actual (`actual = total`). Ciclo, cabecera, eventos, tiempo y todo lo demás quedan como estaban. La acción enviada es válida en todo: estructura `{ indice, respuesta }` correcta, la `secuencia` esperada, `ahora` dentro del tiempo y una respuesta bien formada. Se prueba con `indice = total` y con el último índice válido. Comprueba que `aplicar` devuelve `FUERA_DE_TURNO` y que la partida queda idéntica, sin evento nuevo. Además, `reconstruir` con esos mismos eventos y esa caché da `CACHE_DISTINTA` |
| CR-27 | **El ejercicio actual según el estado (DCR-9).** (1) **No iniciada:** `vista` pública y completa dan `actual: null`; se recorren todas las hojas de lo expuesto y no aparece ningún enunciado, opción ni respuesta del contenido, ni del primer ejercicio ni de otro; `aplicar` antes de `iniciar` da `NO_INICIADA` sin cambiar nada. (2) **En curso:** justo después de `iniciar`, `actual.indice` es 0. Después de cada respuesta válida (`ACIERTO` o `FALLO`) **que no es la última**, `actual.indice` aumenta en uno. Después de la **última** respuesta, la partida termina por `sin-ejercicios` en esa misma acción y `actual` pasa a `null` (DCR-8 y DCR-9). Una respuesta **rechazada** (`ACCION_INVALIDA`, `FUERA_DE_TURNO`, `OPCION_INVALIDA` o `LETRAS_INCORRECTAS`) no cambia `actual.indice` ni avanza el ejercicio: la vista es idéntica antes y después. (3) **Terminada** por `sin-ejercicios` y por tiempo sincronizado: `actual: null`. (4) **Vencida sin sincronizar:** `vista` da `cierrePendiente: true` y `actual: null`, y la partida original sigue igual (comparación completa antes y después de llamar a `vista`, incluido `ciclo: "en-curso"`). Además, `proyectar` llamado directamente con un estado en el índice 0 y `ciclo` `no-iniciada` o `terminada` da `actual: null`: decide por el ciclo y no por el índice |

**Criterios de aceptación:**
1. CR-1 a CR-27 aprueban.
2. **Las 153 pruebas actuales no cambian de estado.** Se compara por nombre, con y sin diccionario. Lo esperado es **180 / 0 / 0** con diccionario y **178 / 2 / 0** sin él.
3. NU-11 aprueba.
4. `tsc` en modo estricto no da errores.
5. CI pasa en Linux y en Windows.
6. El reporte del validador sobre la muestra es idéntico al de ahora.
7. No se agregan dependencias.

## 6. Dependencias y riesgos

- **Dependencias:** solo E3.1. No agrega paquetes.
- **R-1, agotar los ejercicios.** La muestra tiene 20. Si un jugador rápido contesta cada uno en 1,5 a 2 s, los termina en 30 a 40 s (probable). Por DCR-2 queda pendiente para E4. El motor cierra bien la partida en ese caso, pero no puede evitar que pase (DCR-8).
- **R-2, adaptador.** `enunciado` tiene que armarse según la tabla de §2.1. Si el adaptador pone `letras` en otro orden, la huella cambia, pero el juego sigue siendo correcto.
- **R-3, puntuación (P-19).** Como el fallo no penaliza, en las preguntas con opciones conviene adivinar al azar: es un 25 % de acierto sin ningún costo (con 4 opciones). No es un tema del motor, pero condiciona la fórmula de E3.6 y E4 (ver DCR-7).
- **R-4, prototipo:** las respuestas viajan al navegador.

## 7. Contradicciones detectadas

| # | Dónde | Contradicción | Propuesta |
|---|---|---|---|
| K-1 | E2 §5.5 CR-11, «cambiar un texto de ayuda no la cambia» | El esquema 1 no tiene campo de ayuda y rechaza los campos extra con `ERROR_CONTENIDO`. Lo que hay que probar es que el adaptador lo descarte | Resuelta por K-1 A (aprobada): una enmienda en `docs/e2-enmiendas-e3.5.md`. En el motor, CR-11 prueba el `ERROR_CONTENIDO`; el descarte se prueba en E3.8 (IN-2) |
| K-2 | E1 `types.ts` frente al esquema 1 | En E1 cada tipo tiene campos propios (`letras`, `definicion`, `pista`) y el anagrama no tiene `opciones`. El esquema usa `enunciado` y `opciones` para todos | Resuelta por K-2 A (aprobada): la correspondencia de §2.1 la aplica el adaptador de E3.8. E1 no se modifica |
| K-3 | P-12 («el contenido garantiza un mínimo de 20») frente a E1 | El validador de E1 trata el mínimo como **aviso**, no como error, y la muestra tiene justo 20 | Resuelta por DCR-2: E1 no cambia y el tema pasa a E4 |
| K-4 | DCR-2, «garantía técnica», frente a P-12 | Leída al pie de la letra, el motor no la puede cumplir | **Resuelta por tu aclaración:** es una garantía de integridad, no de duración (DCR-8) |

No encontré contradicciones con E3.1 a E3.4.

## 8. Decisiones

### 8.1. Ya decididas

**DCR-1, visibilidad después de responder** (aprobada por Mariano el 2026-12-22, opción A):
- Solo se informa si la respuesta fue correcta o incorrecta.
- La respuesta correcta no se revela nunca: ni después del ejercicio ni al terminar la partida.
- Rige igual en diaria y en práctica.

**DCR-2, mínimo de ejercicios** (aprobada por Mariano el 2026-12-22): **E1 no se modifica en esta etapa** y el mínimo queda pendiente para E4. Hay que distinguir dos cosas:

| | Qué es | Dónde vive | En E3.5 |
|---|---|---|---|
| **Advertencia editorial** | Si un día tiene menos de 20 ejercicios, el validador de E1 da un **aviso**, no un error (`contrarreloj_minimo_ejercicios` en `config.json`) | E1 | No cambia. Queda para E4, con datos reales de duración |
| **Garantía técnica** | Nunca hay una partida en curso sin ejercicios para responder: si se acaban, termina según P-12 | Motor | DCR-8. No garantiza que los ejercicios alcancen para el minuto |

**DCR-9, ejercicio actual fuera de la partida en curso** (aprobada por Mariano el 2026-12-23): `actual` es `null` si la partida no empezó, si terminó por tiempo o por `sin-ejercicios`, y si está vencida pero todavía no sincronizada; en ese caso la vista proyecta el cierre sin modificar la partida original. Con la partida en curso, `actual` trae el ejercicio disponible, con `indice` desde 0. Detalle y tipos en §2.5; prueba CR-27.

### 8.2. DCR-3 a DCR-7

**Todas aprobadas por Mariano el 2026-12-23, con la opción recomendada:** DCR-3 A, DCR-4 A′, DCR-5 A, DCR-6 A y DCR-7 A. Se conservan las alternativas como registro de la decisión.

---

#### DCR-3. ¿Qué lleva el `enunciado` de una intrusa?

**Problema.** En E1, la intrusa tiene `opciones`, `respuesta` y `explicacion`, pero no tiene enunciado: la consigna es siempre la misma («¿Cuál no pertenece?»). El esquema 1 exige un `enunciado` de tipo cadena en todos los ejercicios.

**Alternativas:**

| | Qué hace |
|---|---|
| A | `enunciado = ""`. La consigna la pone la interfaz, porque depende del tipo. El motor exige `""` en la intrusa |
| A′ | Igual que A, pero el motor acepta cualquier cadena en la intrusa |
| B | El adaptador escribe en `enunciado` la consigna fija, «¿Cuál no pertenece?» |
| C | E1 agrega un enunciado por intrusa. **Modifica E1**, así que queda fuera de esta etapa |

**Recomiendo A.**
- La consigna es un texto de la interfaz, como el nombre de la categoría en Conexiones (DC-1). Si la ponemos en la definición, la huella dependería de cómo está redactada.
- Exigir `""`, y no aceptar cualquier cadena (A′), evita que el mismo ejercicio produzca dos huellas distintas según quién lo arme.

**Consecuencias:**

| | A | B |
|---|---|---|
| Motor | Regla de contenido válido: la intrusa lleva `""` | La intrusa lleva un enunciado no vacío |
| Contenido (E1) | Sin cambios | Sin cambios |
| Huella | No depende de textos de la interfaz | Si cambia la redacción de la consigna, cambian todas las huellas |
| Puntuación | Ninguna | Ninguna |
| Adaptador E3.8 | Escribe `""` | Escribe la consigna, que tiene que ser una constante única |
| Pruebas | CR-8: intrusa con enunciado da `ERROR_CONTENIDO` | CR-8: intrusa sin enunciado da `ERROR_CONTENIDO` |

---

#### DCR-4. ¿Cómo se compara la respuesta en las preguntas con opciones?

**Problema.** E2 dice que la respuesta es «una opción», pero no dice cómo se compara. Hay dos riesgos:
- **Opciones que difieren en una tilde.** Dos opciones válidas pueden ser distintas solo por una tilde (`PAPA` y `PAPÁ`).
- **Huella igual, comportamiento distinto.** La huella pasa las cadenas a NFC. Por eso una definición con `RELOJ` en NFD y otra con `RELOJ` en NFC tienen la misma huella. Si el motor comparara byte a byte, esas dos definiciones con la misma huella podrían dar resultados distintos (probable que pase alguna vez, si el contenido se copia desde otras herramientas).

**Alternativas:**

| | Qué hace |
|---|---|
| A | Texto exacto, byte a byte |
| **A′** | **Texto exacto después de pasar los dos lados a NFC.** Las mayúsculas y las tildes siguen importando; solo se iguala la codificación |
| B | Comparación con `normalizar`: ignora mayúsculas y tildes |
| C | Por posición de la opción (`{ indice, opcion: 2 }`) |

Sobre cada alternativa:
- **A** puede romper la regla de que la misma huella da el mismo comportamiento.
- **B** confunde `PAPA` con `PAPÁ`. Para usarla habría que agregar una regla nueva de contenido, «opciones distintas tras normalizar», que hoy E1 no exige.
- **C** es lo más robusto, pero cambia la forma de la acción respecto de E2 («la respuesta es una opción») y obliga a usar dos formas de acción distintas, una para el anagrama y otra para las preguntas con opciones.

**Recomiendo A′.** Mantiene la forma de E2, conserva la diferencia entre `PAPA` y `PAPÁ`, y garantiza que la misma huella dé el mismo comportamiento.

**Consecuencias:**
- **Motor:** compara `respuesta.normalize("NFC") === opcion.normalize("NFC")`. Las opciones repetidas se detectan en NFC.
- **Contenido (E1):** sin cambios. E1 ya rechaza las opciones repetidas exactas. El motor también las rechaza, y además las que solo difieren en NFC (§2.2, CR-8).
- **Puntuación:** ninguna.
- **Adaptador E3.8:** copia las opciones sin cambios.
- **Interfaz:** envía el texto de la opción tal como lo recibió en la vista.
- **Pruebas:**
  - CR-14: `reloj` y `RELOJ ` con espacio dan `OPCION_INVALIDA`; el NFD da `ACIERTO`; `PAPA` y `PAPÁ` se distinguen.
  - CR-8: dos opciones iguales en NFC dan `ERROR_CONTENIDO`.

---

#### DCR-5. ¿Cuántas opciones exige el motor como mínimo?

**Problema.** E1 da error si hay menos de 3 opciones. El motor necesita saber qué acepta. Si no hay ninguna regla, una pregunta con 1 sola opción sería un acierto regalado.

**Alternativas:**

| | Qué exige el motor |
|---|---|
| **A** | **Al menos 2. El mínimo de 3 sigue siendo de E1** |
| B | Al menos 3, igual que E1 |
| C | Exactamente 4 (todos los ejercicios de la muestra tienen 4) |

- B duplica una regla editorial en el motor, igual que lo que evitamos con los 20-30 de Constructor (O-5).
- C impone algo que E1 no exige.

**Recomiendo A.** Con 2 opciones ya hay una elección real. El número exacto es una decisión editorial y vive en un solo lugar, E1.

**Consecuencias:**
- **Motor:** regla «≥ 2 opciones».
- **Contenido (E1):** sin cambios. Mantiene su regla de 3.
- **Puntuación:** la probabilidad de acertar al azar es 1 sobre la cantidad de opciones. Si P-19 la quiere tener en cuenta, puede tomarla del ejercicio por su `indice` sin cambiar el formato.
- **Adaptador E3.8:** ninguna.
- **Pruebas:** CR-8: 1 sola opción da `ERROR_CONTENIDO`; con 2 opciones el contenido es válido.

---

#### DCR-6. ¿La vista muestra el total de ejercicios?

**Problema.** La interfaz necesita algo para mostrar el avance. Hay que decidir si el jugador sabe cuántos ejercicios hay.

**Alternativas:**

| | Qué muestra la vista |
|---|---|
| **A** | **`total`, además de `aciertos` y `fallos`** (por ejemplo, «7 de 20») |
| B | Solo los respondidos, sin total |
| C | Cuántos quedan |

**Recomiendo A.**
- Es coherente con Constructor («12 de 26», aprobado).
- No revela ninguna respuesta.
- Con DCR-2 abierto, mostrar el total le avisa al jugador que se puede quedar sin ejercicios.

C equivale a A, porque `total − respondidos` da lo mismo. B esconde información que el jugador igual descubre al terminar.

**Consecuencias:**
- **Motor:** la vista incluye `total`.
- **Contenido:** ninguna.
- **Puntuación:** si P-19 premia terminar todos los ejercicios o el tiempo que sobra, conocer el total cambia la estrategia del jugador. Es preferible que esa información sea visible para todos por igual.
- **Adaptador E3.8:** ninguna.
- **Pruebas:** CR-19 comprueba la lista exacta de claves.

---

#### DCR-7. ¿Cómo se pasa un ejercicio sin responderlo?

**Problema.** E2 no prevé una acción de "pasar". Pero el jugador siempre puede avanzar con un fallo:
- en las preguntas con opciones, tocando cualquiera;
- en el anagrama, reenviando las letras sin cambios, que no son la respuesta: lo garantiza el motor en `verificarContenido` (§2.2, CR-8), además de E1.

Como el fallo no penaliza (A), pasar no cuesta nada. Además, las métricas no distinguirían "pasó" de "se equivocó".

**Alternativas:**

| | Qué hace | Cambia E2 |
|---|---|---|
| **A** | **No hay acción de pasar. Se avanza con un fallo, y la interfaz puede ofrecer un botón que envíe las letras sin cambios** | No |
| B | Acción explícita `{ indice, pasar: true }` con el código `PASADO` (tipo 2, avanza y no puntúa) | Sí: agrega un código y una acción a §2.4 |
| C | Prohibir el pase implícito en el anagrama: reenviar las letras sin cambios da un rechazo, `SIN_CAMBIOS`. Un jugador trabado en un anagrama difícil se queda sin poder avanzar hasta que se acabe el tiempo | Sí |

**Recomiendo A, por ahora.** No agrega reglas a E2 y alcanza para jugar. B es un contrato más prolijo y sirve si P-19 quiere tratar distinto el pase y el error, pero esa decisión depende de la fórmula, que se calibra en E4. Si después se elige B, se agrega como versión de reglas 2 sin romper las partidas de la versión 1. C la desaconsejo por la experiencia de juego.

**Consecuencias:**

| | A | B |
|---|---|---|
| Motor | Sin código nuevo | Código `PASADO` y nueva forma de acción |
| Contenido | Ninguna | Ninguna |
| Puntuación | Pasar y fallar son lo mismo. Adivinar al azar en las preguntas con opciones no tiene costo (R-3) | Se puede tratar distinto pasar y fallar |
| Adaptador E3.8 | Ninguna | Ninguna |
| Métricas (E3.6) | Pasar y fallar quedan juntos | Quedan separados |
| Pruebas | CR-15: las letras sin cambios dan `FALLO` y avanza | CR-15: `PASADO` |

**Garantía en el motor (agregada el 2026-12-23):** que reenviar las letras dé `FALLO` depende de que el enunciado no sea igual a la respuesta. Desde la revisión 3, eso lo verifica también el motor en `verificarContenido` (§2.2, CR-8), y deja de depender solo de E1.

### 8.3. DCR-8, K-1 y K-2

**Aprobadas por Mariano el 2026-12-23:** DCR-8 A (invariante de integridad y guarda defensiva), K-1 A (enmienda a E2, que va en `docs/e2-enmiendas-e3.5.md` y deja intacto el documento original de E2; el descarte se prueba en E3.8) y K-2 A (traduce el adaptador de E3.8).

**DCR-8. Garantía de integridad: no hay partidas activas sin ejercicios** (K-4)

**Requisito, con tus palabras (aclaración del 2026-12-22):**
- Una partida nunca puede quedar `en curso` cuando ya no hay ejercicios para responder.
- Si se acaban los ejercicios, la partida termina según P-12.
- Esto **no** significa que el motor deba garantizar que los ejercicios alcancen para todo el minuto, ni inventar ejercicios, ni repetirlos, ni estirar la duración.
- Cuántos ejercicios hay depende del contenido editorial y de la velocidad del jugador.

**Alternativas:**

| | Qué garantiza el motor |
|---|---|
| **A** | **Invariante de integridad: si la partida está `en curso`, hay un ejercicio actual para responder (`actual < ejercicios.length`).** Al responder el último ejercicio, la partida termina en esa misma acción con `sin-ejercicios` (P-12). No espera a que se acabe el tiempo y no deja un estado intermedio. Con 0 ejercicios la partida no se puede crear (`ERROR_CONTENIDO`), así que ninguna empieza sin ejercicios |
| B | Además, que los ejercicios alcancen para el tiempo: repetir, reciclar o exigir un tiempo mínimo por respuesta. **Lo descartaste explícitamente** |

**¿A cumple exactamente el requisito?** Sí, y no agrega nada más (seguro):
- **Cubre** la única forma de llegar a "sin ejercicios", que es responder el último, porque cierra la partida en esa misma acción. También cubre la creación de una partida con 0 ejercicios.
- **No extiende, repite ni inventa nada.** El motor no tiene ningún mecanismo para eso, y la duración sigue siendo `duracionMs`.
- **El tiempo no puede romper el invariante.** El cierre por tiempo lleva la partida a `terminada`, nunca a un estado sin ejercicio mientras sigue en curso.

Para que la garantía valga también fuera del flujo normal, A incluye tres precisiones:
1. **Partidas que vienen de afuera.** `reconstruir` rechaza las secuencias que dejarían una partida en curso sin ejercicios. Si falta el fin del último ejercicio, da `CIERRE_FALTANTE`. Si la caché fue alterada (por ejemplo, `actual = total` con el ciclo en curso), da `CACHE_DISTINTA`. El núcleo ya hace las dos cosas.
2. **Defensa en `evaluar`.** Si a `aplicar` le llega una partida manipulada a mano, sin pasar por `reconstruir`, que está en curso y sin ejercicio actual, `evaluar` la rechaza con `FUERA_DE_TURNO` y no la modifica. Así no puede responder un ejercicio que no existe. Esta guarda es nueva en esta revisión y no cambia ninguna regla.
3. **Qué significa "activa".** Una partida `no-iniciada` no está activa. Una partida con ejercicios no puede quedar en curso sin ejercicio actual, y una con 0 ejercicios nunca se crea.

**Consecuencias:**
- **Motor:** el invariante «en curso ⇒ `actual < ejercicios.length`», el cierre `sin-ejercicios` en la misma acción y la guarda defensiva en `evaluar`.
- **Contenido:** ninguna. La cantidad queda para E4 (DCR-2).
- **Puntuación:** si un jugador termina antes del minuto, P-19 decide si el tiempo que sobra vale algo. El motor no lo resuelve.
- **Adaptador E3.8:** ninguna.
- **Pruebas:** CR-5 y CR-18 (cierre en la misma acción), CR-8 (0 ejercicios), CR-10 (`CIERRE_FALTANTE` y `CACHE_DISTINTA`), CR-22 (el invariante en cada paso de 500 partidas) y **CR-26**, nueva: una partida manipulada en curso sin ejercicio actual da `FUERA_DE_TURNO` y no cambia.

---

**K-1. CR-11 y el texto de ayuda**

**Problema.** E2 §5.5 pide en CR-11 que «cambiar un texto de ayuda no cambie la huella». Pero el esquema 1 no tiene un campo de ayuda, y cualquier campo extra da `ERROR_CONTENIDO` (§1.8, el mismo criterio que en E3.3). Por eso esa parte de CR-11 no se puede cumplir en el motor tal como está escrita.

**Alternativas:**

| | Qué hace | Cambia |
|---|---|---|
| **A** | **Enmienda a E2 (como C-3 en E3.3).** En el motor, CR-11 prueba la huella y que un campo `explicacion` da `ERROR_CONTENIDO`. La propiedad "la ayuda no cambia la huella" pasa a E3.8, donde se prueba que el adaptador descarta `explicacion` antes de armar la definición (IN-2) | El texto de una prueba de E2, mediante una enmienda nueva |
| B | Agregar `explicacion` al esquema 1 y excluirla de la huella | El esquema 1: rompe las huellas de E3.1 a E3.4 y obliga a una versión nueva del esquema. Además, la explicación llegaría al motor, en contra de DCR-1 |
| C | Dejar CR-11 como está e implementar solo la mitad que se puede cumplir, sin enmienda | Nada, pero E2 queda con una prueba incumplible y sin documentar |

**Recomiendo A.** Es el mismo camino que aprobaste para la categoría de Conexiones. B choca con DCR-1, porque la explicación revela la respuesta. C deja una contradicción escrita.

**Consecuencias de A:**
- **Motor:** ninguna regla nueva. El esquema 1 no cambia.
- **Contenido:** ninguna.
- **Puntuación:** ninguna.
- **Adaptador E3.8:** tiene que descartar `explicacion`, y se agrega a IN-2.
- **Documentación:** una enmienda nueva en `docs/e2-enmiendas-e3.5.md`. E2 queda intacto.

---

**K-2. Correspondencia entre E1 y el esquema 1**

**Problema.** Los ejercicios de E1 tienen campos según el tipo (`letras`, `definicion`, `pista`), y el anagrama no tiene `opciones`. El esquema 1 usa los mismos campos en todos: `enunciado` y `opciones`. Alguien tiene que traducir uno al otro.

**Alternativas:**

| | Quién traduce | Cambia |
|---|---|---|
| **A** | **El adaptador de E3.8, con la tabla de §2.1. E1 no se toca** | Le asigna una responsabilidad a E3.8 |
| B | E1 adopta el formato del esquema (`enunciado` y `opciones` en todos) | **Modifica E1:** tipos, validador, pruebas y muestra. Fuera del alcance |
| C | El motor acepta los dos formatos | El esquema 1 y la huella: una misma definición tendría dos huellas posibles |

**Recomiendo A.** Es el mismo criterio que DCO-1 (aprobada): el motor recibe el esquema 1 y E3.8 traduce. Mientras no exista el adaptador, la muestra del 04/01 no se puede jugar directamente en el motor, igual que en Conexiones y en Constructor.

**Consecuencias de A:**
- **Motor:** ninguna.
- **Contenido:** ninguna.
- **Puntuación:** ninguna.
- **Adaptador E3.8:** tiene que aplicar la tabla de §2.1. Para la intrusa, según DCR-3. Copia las opciones sin cambios, según DCR-4. Descarta `explicacion`, según K-1. Y lo tiene que probar.
- **Riesgo:** si el adaptador cambia el orden de las letras del anagrama, la huella cambia pero el juego sigue siendo correcto (R-2).

## 9. Revisión de CR-1 a CR-27

Revisé cada prueba contra E2 §2.4, §1.5 y §5.5, contra las enmiendas A, B, C y O, contra E1 y contra DCR-1 y DCR-2.

| Prueba | Fuente | Estado |
|---|---|---|
| CR-1 | E2 §5.5, ampliada | Sin contradicciones. Agrega `OPCION_INVALIDA` con un texto ajeno y lo distingue de `FALLO` sobre el mismo ejercicio (revisión 3) |
| CR-2 a CR-7, CR-9, CR-10 | E2 §5.5 | Sin contradicciones |
| CR-8 | E2 §5.5, ampliada | Sin contradicciones, con DCR-3, DCR-4 y DCR-5 aprobadas. Cubre solo contenido inválido, incluido el mal formado sin excepciones (revisión 5) |
| CR-11 | E2 §5.5, enmendada por K-1 | Sin contradicciones, con K-1 aprobada |
| CR-12, CR-13 | P-11 y R-11 (ñ) | Sin contradicciones |
| CR-14 | Nueva | Sin contradicciones, con DCR-4 A′ aprobada |
| CR-15 | Nueva | Sin contradicciones, con DCR-7 A aprobada |
| CR-16 a CR-18, CR-20, CR-21, CR-23, CR-24 | Nuevas | Sin contradicciones. CR-20 es coherente con DCR-1: la vista completa es representación interna (§2.5) |
| CR-19 | Nueva | Sin contradicciones, con DCR-1 y DCR-6 aprobadas |
| CR-22 | Nueva | Agrega el invariante de DCR-8: en curso ⇒ hay `actual` |
| CR-25 | Nueva | Sin contradicciones. Distingue lo expuesto de lo interno (§2.5) |
| CR-26 | Nueva | Sin contradicciones, con DCR-8 A aprobada |
| CR-27 | Nueva (revisión 4), precisada en la revisión 5 | Sin contradicciones, con DCR-9 aprobada. Usa `NO_INICIADA` del núcleo sin cambiarlo |

Resultado: **no hay contradicciones** con E1, E2 y sus enmiendas, E3.1 a E3.4 ni con DCR-1 a DCR-9, K-1 y K-2. No queda ninguna prueba condicionada.

**Pruebas agregadas en la revisión 2** (ya incluidas en la tabla de §5):
- **CR-25**: cubre la condición de DCR-1 «ni al finalizar la partida».
- **CR-26**: cubre DCR-8.

En la revisión 3 no se agregan pruebas. El caso de `OPCION_INVALIDA` entra en CR-1, así que los conteos no cambian.

En la revisión 4 se agrega **CR-27** (DCR-9). Con las tres, lo esperado es **180 / 0 / 0** con diccionario y **178 / 2 / 0** sin él.

**Contratos que verifica cada prueba** (todos tienen al menos una prueba y ninguna prueba está asignada a un contrato que no verifica):

| Contrato (sección) | Pruebas |
|---|---|
| §2.1 Representación y correspondencia (K-2) | CR-7 (los 4 tipos con la forma del esquema 1). La traducción desde E1 se prueba en E3.8 |
| §2.2 Contenido válido (DCR-3, DCR-4, DCR-5) | CR-8 |
| §2.2 Contenido mal formado: `ERROR_CONTENIDO` sin excepciones | CR-8 |
| §2.2 Campo de ayuda (K-1) | CR-11 |
| §2.3 Paso 0, `ACCION_INVALIDA` | CR-16 |
| §2.3 Paso 1, `FUERA_DE_TURNO` por índice | CR-2, CR-17 |
| §2.3 Paso 1, guarda defensiva (DCR-8) | CR-26 |
| §2.3 Paso 2a, `OPCION_INVALIDA` | **CR-1 (c)** (texto ajeno a todas las opciones) y CR-14 (variantes de una opción existente) |
| §2.3 Paso 2b, `LETRAS_INCORRECTAS` | CR-4, CR-13 |
| §2.3 Pasos 3 y 4, `ACIERTO` y `FALLO` | CR-1 (a, b), CR-3, CR-12, CR-14, CR-24 |
| §2.3 Sin acción de pasar (DCR-7) | CR-15 |
| Clasificación de §1.5 | CR-9 |
| §2.4 Fin `sin-ejercicios` | CR-5, CR-18 |
| §2.4 Fin por tiempo | CR-6, CR-23 |
| Rechazos del núcleo (`NO_INICIADA`, `PARTIDA_TERMINADA`, `TIEMPO_INVALIDO`, `SECUENCIA_INVALIDA`) | CR-2 (`SECUENCIA_INVALIDA`), CR-23 (los otros tres) |
| §2.4 Invariante de integridad (DCR-8) | CR-22 (en cada paso) y CR-26 |
| §2.5 Vista pública y `total` (DCR-1, DCR-6) | CR-19 |
| §2.5 Ejercicio actual según el estado (DCR-9) | CR-27 (los cuatro estados), CR-19 y CR-25 |
| §2.5 Vista completa (interna) | CR-20 |
| §2.5 Lo expuesto frente a lo interno, al terminar (DCR-1) | CR-25 |
| §2.6 Eventos y replay | CR-10, CR-22 |
| §2.6 Huella | CR-11 |
| §2.7 Práctica y diaria | CR-21 |

**Revisión de cuatro puntos** (pedida por Mariano el 2026-12-23):

| Punto | Resultado | Corrección en la propuesta |
|---|---|---|
| 1. `dificultad` | **La atribución de §10 a la huella era correcta.** La valida `canonizar` según `ESQUEMA_1` (`esquema1.ts:94`, `canonico.ts:50-52`), y `crearPartida` la convierte en `ERROR_CONTENIDO` (`nucleo.ts:114-116`). Lo que faltaba: CR-8 no exigía comprobar el `motivo`, así que podía pasar por un efecto secundario (otro rechazo de `verificarContenido`, que corre antes) | §2.2, tabla «Qué capa valida qué». CR-8 comprueba el `motivo` de cada caso y tiene casos de control válidos |
| 2. Normalización | **Confirmada.** La misma `normalizar` (`texto/index.ts`, R-11) en los tres usos. La ñ es distinta de la n. `NARANJA` y `Naránja` frente a `naranja` dan `ERROR_CONTENIDO` | §2.3, «Una sola normalización». CR-8 suma el caso de contenido con `N` en lugar de `Ñ` y su control válido |
| 3. Rechazos sin mutaciones | **Faltaba exigirlo de forma explícita** en CR-2, CR-4, CR-16 y CR-17. Solo CR-1 (c) y CR-22 lo pedían | CR-2, CR-4, CR-16 y CR-17 exigen partida idéntica, sin evento y sin cambios en `actual`, `aciertos` ni `fallos`. CR-1 distingue `FALLO` (opción existente incorrecta) de `OPCION_INVALIDA` (texto ajeno) sobre el mismo ejercicio |
| 4. Visibilidad | **Había dos huecos.** (a) CR-19 decía que ninguna respuesta aparece en ninguna clave, pero la correcta está siempre entre las opciones del ejercicio en curso: tal como estaba, la prueba no se podía cumplir. (b) §2.5 no decía qué muestra `actual` antes de iniciar ni con la partida vencida sin sincronizar | CR-19: la respuesta solo puede aparecer como una de las opciones en curso, sin marca. §2.5: `actual` es `null` fuera de `en-curso`. CR-25 recorre todas las hojas de lo expuesto en los cuatro casos de cierre y comprueba que lo interno conserva las respuestas |

La precisión que quedó abierta en este punto (que `actual` sea `null` antes de iniciar) es ahora **DCR-9**, aprobada (§2.5 y CR-27).

## 10. Casos límite y la prueba que los cubre

| Área | Caso | Prueba |
|---|---|---|
| **Turno** | Doble respuesta al mismo `indice` | CR-2 |
| | Misma `secuencia` dos veces | CR-2 |
| | Índice anterior, posterior, fuera de rango | CR-17 |
| | Índice no entero, negativo o como cadena | CR-16 |
| **Tiempo** | Respuesta en `venceEn − 1` y en `venceEn` | CR-6 |
| | Vencida sin sincronizar (`cierrePendiente`) | CR-23 |
| | Antes de iniciar, después de terminar, reloj que retrocede | CR-23 (`NO_INICIADA`, `PARTIDA_TERMINADA`, `TIEMPO_INVALIDO`) |
| **Fin** | Último ejercicio acertado o fallado (puntuable sí o no) | CR-5 |
| | Un solo ejercicio | CR-18 |
| | Nunca en curso sin ejercicio actual | CR-22, CR-26 (DCR-8) |
| | Partida manipulada en curso sin ejercicio, con acción válida en todo lo demás | CR-26 (DCR-8: `FUERA_DE_TURNO` sin cambios; `reconstruir` da `CACHE_DISTINTA`) |
| **Anagrama** | Mayúsculas, tildes, espacios en los bordes, NFD | CR-3 |
| | Letras de más o de menos, distintas, vacío, espacio interno | CR-4 |
| | Otra palabra válida con las mismas letras | CR-12 |
| | ñ frente a n | CR-13 |
| | Letras reenviadas sin cambios | CR-15 (DCR-7) |
| **Opciones** | Opción existente con mayúsculas o tildes distintas, o con un espacio sobrante | CR-14 (DCR-4) |
| | NFD frente a NFC | CR-14 (DCR-4) |
| | `PAPA` frente a `PAPÁ` | CR-14 (DCR-4) |
| | Texto del jugador que no coincide con ninguna opción | CR-1 (c) (`OPCION_INVALIDA`, sin avance, sin evento, partida idéntica) |
| **Acción** | No es un objeto, faltan campos, tipos incorrectos, campos extra | CR-16 |
| **Contenido** | 0 ejercicios, tipo desconocido | CR-8 |
| | Anagrama con opciones o con letras que no forman la respuesta | CR-8 |
| | Anagrama sin desordenar (igual a la respuesta tras normalizar) | CR-8 (garantiza DCR-7 en el motor) |
| | Respuesta editorial fuera de las opciones, opciones repetidas (también en NFC), 1 sola opción | CR-8 (DCR-4, DCR-5) |
| | Enunciados según el tipo (intrusa `""`) | CR-8 (DCR-3) |
| | `dificultad` no entera | CR-8 (la rechaza la huella: `ESQUEMA_1` y `canonizar`; se comprueba el `motivo`) |
| | Campo `explicacion` | CR-11 (K-1) |
| **Replay** | `ACIERTO` alterado, índice alterado, fin faltante, parámetros no oficiales, caché alterada | CR-10 |
| | Práctica presentada como diaria | CR-21 |
| **Visibilidad** | En cada paso: claves exactas y `total` | CR-19 (DCR-1, DCR-6) |
| | Al terminar (por `sin-ejercicios`, por tiempo sincronizado y vencida sin sincronizar) y en un rechazo posterior: lo expuesto no filtra nada, lo interno conserva las respuestas | CR-25 (DCR-1) |
| | La respuesta aparece entre las opciones del ejercicio en curso, sin marca | CR-19 |
| | Antes de iniciar no se ve ningún ejercicio (`actual = null`) | CR-27 (1) y CR-19 |
| | Vencida sin sincronizar: la vista da `actual = null` y no modifica la partida | CR-27 (4) y CR-25 |
| | `proyectar` con índice 0 y ciclo distinto de `en-curso` | CR-27 |
| | Mutaciones: ningún rechazo cambia la partida, los eventos, el índice ni los contadores | CR-1 (c), CR-2, CR-4, CR-16, CR-17 y CR-22 |
| | Anagrama con N donde va Ñ | CR-8 |
| | Contenido mal formado (`null`, tipos equivocados, campos ausentes): `ERROR_CONTENIDO` sin excepción | CR-8 |
| | Última respuesta: termina y `actual` pasa a `null`; respuesta rechazada: el índice no cambia | CR-27 (2) |
| | Vista completa (interna) | CR-20 |
| | Práctica igual que diaria | CR-21 |
| **Exhaustiva** | Solo la respuesta editorial acierta | CR-24 |

## 11. Estado de las decisiones

| Decisión | Tipo | Estado |
|---|---|---|
| DCR-1 | Diseño | **Aprobada (A)**, 2026-12-22 |
| DCR-2 | Editorial | **Aprobada:** E1 no cambia; queda para E4. 2026-12-22 |
| DCR-3 (enunciado de la intrusa) | Técnica | **Aprobada (A)**, 2026-12-23 |
| DCR-4 (comparación en NFC) | Técnica | **Aprobada (A′)**, 2026-12-23 |
| DCR-5 (mínimo de 2 opciones) | Técnica | **Aprobada (A)**, 2026-12-23 |
| DCR-6 (mostrar el total) | Diseño | **Aprobada (A)**, 2026-12-23 |
| DCR-7 (sin acción de pasar) | Diseño | **Aprobada (A)**, 2026-12-23 |
| DCR-8 (integridad y guarda defensiva) | Diseño | **Aprobada (A)**, 2026-12-23 |
| DCR-9 (`actual` es `null` fuera de la partida en curso) | Diseño | **Aprobada**, 2026-12-23 |
| K-1 (CR-11, enmienda a E2) | Documentación | **Aprobada (A)**, 2026-12-23. Va en `docs/e2-enmiendas-e3.5.md`, en el commit de documentación |
| K-2 (correspondencia E1 → esquema) | Responsabilidad de E3.8 | **Aprobada (A)**, 2026-12-23 |

| Regla del anagrama desordenado en el motor (§2.2, CR-8) | Contenido válido | **Aprobada como documentación**, 2026-12-23. Se implementa dentro de E3.5 |

**Lo que queda pendiente:** tu autorización explícita para implementar E3.5 completa, incluida la regla del anagrama desordenado.
