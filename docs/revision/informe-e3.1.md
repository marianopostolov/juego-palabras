# Informe técnico E3.1: núcleo genérico del motor

**Fecha:** 2026-12-22 · **Especificación:** `docs/e2-diseno-motor.md` (E2 v0.6) · **Estado:** entregado para revisión. No incluye E3.2 ni ninguna etapa posterior.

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
  - `crearNucleo(disciplinas)`, que devuelve `crearPartida`, `iniciar`, `sincronizar`, `aplicar`, `vista` y `reconstruir`.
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
| `packages/engine/test/nucleo.test.ts` | Nuevo: NU-1 a NU-10, NU-13, NU-14, NU-17, NU-19 a NU-23 | 400 |
| `packages/engine/test/huella.test.ts` | Nuevo: NU-15, NU-16, NU-18 y huella del léxico | 144 |
| `packages/engine/test/dependencias.test.ts` | Nuevo: NU-11 | 61 |
| `tools/content/validator.ts` | **Modificado (E1):** se borra la definición local de `normalizar`, que pasa a importarse del motor y se reexporta con el mismo nombre (R-11). Ninguna otra línea cambia | −5 / +3 |
| `package.json` | **Modificado (E0):** el script `test` agrega `"packages/engine/test/*.test.ts"`. Es necesario para que GitHub Actions corra las pruebas del motor | 1 |
| `docs/revision/informe-e3.1.md` | Nuevo: este informe | — |

Sin dependencias nuevas: no hay `node_modules` ni `package-lock.json`.

## 3. Decisiones de implementación

1. **`crearNucleo(disciplinas)`.** El núcleo no puede importar disciplinas (§1.2), así que las recibe y devuelve las operaciones del contrato. Cada disciplina cumple la interfaz `ReglasDisciplina`, que declara:
   - Versiones de reglas, con sus versiones de puntuación compatibles y sus parámetros oficiales por contexto.
   - El descriptor de huella por esquema.
   - `verificarContenido`, `estadoInicial`, `evaluar` y `proyectar`.
2. **Copias JSON.** Todo lo que guarda la partida es JSON puro y no comparte referencias con lo que devuelve una disciplina (NU-9).
3. **Rechazos.** Un rechazo devuelve el mismo objeto partida que recibió, así que la identidad se cumple por construcción (NU-13).
4. **`vista` proyecta sobre `sincronizar(p, t).partida`** sin quedársela. Con eso V-2 se cumple por construcción. `vista.secuencia` es la que debe llevar la próxima acción.
5. **Errores de programación.** Un `ahora` que no es un entero, o un `id` vacío, lanzan `TypeError`: son errores de quien llama, no del juego. Cualquier entrada que pueda llegar del jugador (la acción) se rechaza con un código y nunca lanza.
6. **Verificación de tipos.** Corrí `tsc` 5.7 con `strict` sobre `packages/engine/src` mediante `npx`, sin errores y sin agregarlo al repo.

## 4. Desviaciones respecto de E2 v0.6

Las informé antes de implementar. Todas son mínimas, y cualquiera se puede cambiar si no estás de acuerdo.

| # | Qué dice E2 | Qué se hizo y por qué |
|---|---|---|
| D-1 | `aplicar`, `vista` y `sincronizar` no reciben la definición | La partida en memoria incluye el estado derivado, que contiene lo que la disciplina necesita del contenido. Se guardan la cabecera, los eventos y la caché opcional; al cargar, se usa `reconstruir` |
| D-2 | `reconstruir(definicion, cabecera, eventos)`, con `CACHE_DISTINTA` | Se agrega un 4.º parámetro opcional, `estadoGuardado`, para poder comparar la caché |
| D-3 | `crearPartida(definicion, contexto, parametros, ahora)` | Se agrega `id` como 5.º parámetro, porque la cabecera lo exige. `ahora` se valida pero no se guarda, porque la cabecera de §4.2 no tiene fecha de creación |
| D-4 | Sin código para un reloj que retrocede | `TIEMPO_INVALIDO`: rechazada, sin cambios, si `ahora` es anterior al último evento. Sin esto, `aplicar` podía producir listas que `reconstruir` rechaza (`TIEMPO_FUERA_DE_ORDEN`) |
| D-5 | La vista incluye "puntos asegurados" | En E3.1 no hay puntuación (E3.6b), así que la vista no tiene ese campo |
| D-6 | Un evento mal formado no tiene fila en §1.4 | `EVENTO_NO_VALIDO`, verificado después de la huella y antes de `SECUENCIA_ROTA` |
| D-7 | NU-22 (a): "un fin con hueco de `secuencia` da `CIERRE_INVALIDO`" | Con el orden obligatorio de §1.4, ese hueco lo detecta antes `SECUENCIA_ROTA`, y la prueba verifica eso. La condición de `CIERRE_INVALIDO` queda en el código como defensa, pero no se puede alcanzar |
| D-8 | Un grupo de Conexiones sin `ids` no tiene desempate | Dos grupos del mismo nivel sin `ids` serían un empate: `ERROR_CONTENIDO` |
| D-9 | La huella del léxico "la calcula `tools/dictionary`" | La función `huellaLexico` está en `contenido/huella`, según la especificación de §1.8. Conectarla al generador corresponde a R-12, no a E3.1 |
| D-10 | El README de `packages/engine` describe una interfaz vieja | No se tocó (E0) |

**Hallazgos que no corregí:**
- **`normalizar` y la ñ en NFD.** `normalizar` convierte una `ñ` escrita como `n` + U+0303 en `n` (`"man\u0303ana"` → `manana`). Algunos teclados de celular mandan las tildes así (riesgo 3, PO-10). Lo trasladé sin cambios porque R-11 es un traslado y E1 no debía cambiar. **Corregirlo** (normalizar a NFC al principio) **cambia el comportamiento de E1**, así que lo propongo para E3.2, con tu autorización.
- **Errata en E2 §4.2.** Arriba de la tabla quedó un encabezado de tabla suelto (`| Campo | Contenido |`), resto de una versión anterior. No modifiqué el documento.

## 5. Pruebas

### 5.1. Núcleo

| Prueba | Archivo | Resultado local |
|---|---|---|
| NU-1 a NU-10, NU-13, NU-14, NU-17, NU-19 a NU-23 | `nucleo.test.ts` | Aprobadas |
| NU-11 | `dependencias.test.ts` | Aprobada. La verifiqué también con un archivo trampa temporal: detectó `node:fs`, la dependencia prohibida y `Date.now` |
| NU-15, NU-16, NU-18 | `huella.test.ts` | Aprobadas. Los vectores coinciden con los de §1.8: 271 bytes, `293a79650a703ab0`; con `practica`, `f22bb57b2cb83da9` |
| NU-12 | — | No corresponde a E3.1 (va en E3.6b) |
| Extras: errores de `crearPartida` y huella del léxico | `nucleo.test.ts`, `huella.test.ts` | Aprobadas |

En total son 24 pruebas nuevas. NU-20 corre 1.000 secuencias con una semilla fija, así que el resultado es reproducible.

### 5.2. E1: antes y después

Lo comparé prueba por prueba, por nombre, en Linux (Node 22.23.5).

| Entorno | Antes de E3.1 (`466ced7`) | Después de E3.1 | Pruebas que cambiaron de estado |
|---|---|---|---|
| Con `data/dicc.tsv` | 51 aprobadas | 51 aprobadas | Ninguna |
| Sin `data/dicc.tsv` | 49 aprobadas, 2 omitidas, 0 fallidas | 49 aprobadas, 2 omitidas, 0 fallidas | Ninguna |

**`npm test` completo después de E3.1:**
- Con el diccionario: 75 aprobadas.
- Sin el diccionario: 73 aprobadas, 2 omitidas y 0 fallidas.

Las 2 omitidas son las mismas de siempre: las de integración por línea de comandos.

### 5.3. Verificación pendiente

- **GitHub Actions, Linux y Windows:** el resultado va en el mensaje de entrega, porque este informe se escribe antes del push. Ahí no está `data/dicc.tsv`, así que lo esperado es 73 aprobadas, 2 omitidas y 0 fallidas.
- **Windows local:** lo corrés vos con `npm test`. Lo esperado es 73 / 2 / 0 sin el diccionario, o 75 aprobadas con él.

## 6. Limitaciones

- La disciplina de prueba verifica el mecanismo genérico. Las verificaciones específicas (`EVENTO_NO_VALIDO` y `MOTIVO_FIN_INCORRECTO` con reglas reales) se prueban en E3.2 a E3.5.
- La huella no es antifraude y puede tener colisiones (§1.8).
- En el prototipo, la partida y su contenido están en el navegador (R-4, §1.7).
- Las pruebas no tienen verificación de tipos, porque haría falta `@types/node` como dependencia. Solo se verifica el código de `src`.
