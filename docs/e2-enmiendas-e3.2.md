# Enmiendas a E2 surgidas en E3.2 (Palabra oculta)

**Fecha:** 2026-12-22 · **Documentos enmendados:** `docs/e2-diseno-motor.md` (E2 v0.6) y `docs/e2-enmiendas-e3.1.md`. Ninguno de los dos se modifica. · **Aprobación:** Mariano, 2026-12-22, sobre la propuesta `docs/revision/propuesta-e3.2.md`.

Este documento se lee junto con E2 v0.6 y con las enmiendas de E3.1. Donde difieran, vale lo que dice esta enmienda. Cada enmienda indica la sección que reemplaza o completa.

| # | Sección | Origen |
|---|---|---|
| B-1 | §1.8, contenido de Palabra oculta | E-1 |
| B-2 | §5.2 PO-15 y §5.7 IN-2 | E-2 |
| B-3 | §5.2 PO-12 y §2.1 | E-3 (DP-2) |
| B-4 | §1.2 `lexico`, §1.4 orden de `reconstruir` | E-4 (DP-1) |
| B-5 | §1.5, fila de Palabra oculta | E-5 (DP-3, DP-4, DP-8) |
| B-6 | §2.1, visibilidad del objetivo | DP-5, DP-6 |
| B-7 | §2.1, intentos | DP-7, DP-8 |
| B-8 | §5.2, pruebas nuevas PO-16 a PO-21 | Propuesta §5 |

---

## B-1. Nombre del objetivo: editorial y motor (§1.8)

En la tabla de contenido de §1.8, fila de Palabra oculta, se agrega:

> En el formato editorial de E1, `payload.objetivo` es la forma **normalizada** y `payload.mostrar` es la forma con tildes. En la definición del motor, `objetivo` es la forma **con tildes**.
>
> El adaptador (E3.8) toma el `objetivo` del motor de `payload.mostrar`. De `payload.objetivo` solo verifica que sea `normalizar(mostrar)`; ese campo no entra en la definición.

La huella y el esquema 1 no cambian.

## B-2. Pista y notas (§5.2 PO-15, §5.7 IN-2)

En E3.2, PO-15 dice:

> Cambiar el objetivo, su tilde, `lexico.id` o `lexico.huella` cambia la huella. Una definición con un campo fuera del esquema 1 (por ejemplo, una pista) da `ERROR_CONTENIDO`.

La comprobación de que las notas y los campos editoriales no cambian la huella pasa a IN-2 (E3.8), con este agregado:

> El adaptador descarta las notas y los campos editoriales, y cambiarlos no cambia la huella.

Además, el formato editorial de E1 no tiene un campo de pista.

## B-3. Contenido válido de Palabra oculta (§5.2 PO-12, §2.1)

Al crear la partida, el motor exige que el objetivo cumpla todo esto. Si falla algo, el resultado es `ERROR_CONTENIDO` y no se calcula la huella.
1. Es una cadena en NFC y en minúsculas.
2. Solo usa estos caracteres: a-z, ñ, á, é, í, ó, ú y ü.
3. Normalizado, tiene entre **4 y 7 letras**, el mismo rango editorial de E1 (`palabra_oculta_largo`) y el del léxico de R-12.
4. Su forma normalizada existe en el léxico inyectado.
5. `lexico.id` y `lexico.huella` coinciden con los del léxico inyectado (B-4).

PO-12 verifica todos estos casos, además del objetivo vacío y del de 3 letras.

## B-4. Identidad del léxico (§1.2, §1.4)

**§1.2, `lexico`:**

> La interfaz `Lexico` tiene `id`, `huella`, `existe` y `formas`. `huella` es la huella declarada del léxico, calculada con `huellaLexico` (§1.8) por quien lo construye: las pruebas o `tools/dictionary` con R-12. El motor no la recalcula.
>
> Palabra oculta recibe el léxico al crearse, con `crearPalabraOculta(lexico)`. Para reconstruir una partida hay que usar el mismo léxico con el que se jugó.

**§1.4, verificaciones de `reconstruir`.** Se agrega una fila después de "La huella recalculada coincide con la original". Va antes de la fila de estructura de eventos agregada por A-6, y por lo tanto antes de `SECUENCIA_ROTA`:

> | El entorno de la disciplina es el que declara la definición. En Palabra oculta: `id` y `huella` del léxico inyectado iguales a `contenido.lexico` | `CONTENIDO_DISTINTO` | Específica (verificación de entorno opcional de la disciplina) | E3.2 |

La verificación se hace aunque ningún intento cambie de veredicto con el otro léxico.

**Alcance de esta verificación (precisión obligatoria).** La huella declarada **identifica** el léxico; **no demuestra su autenticidad**. Un léxico que declara una huella que no le corresponde pasa la verificación. Es una verificación de identidad, igual que R-14, y **no es un mecanismo antifraude**.

## B-5. Clasificación de Palabra oculta (§1.5)

En la fila de Palabra oculta de la tabla de clasificación:

| Tipo | Contenido |
|---|---|
| Rechazada | `ACCION_INVALIDA` (la acción no es un objeto con una sola clave `palabra` de tipo cadena), y después `CARACTERES_INVALIDOS`, `LARGO_INCORRECTO`, `NO_EXISTE` y `REPETIDA`, en ese orden |
| Aceptada sin puntos | Intento válido que no resuelve, del 1.º al 5.º. Código `INTENTO_FALLIDO` |
| Finalizadora | Intento que resuelve: código `INTENTO_CORRECTO`, motivo `resuelta`, puntuable. Sexto intento fallido: código `INTENTO_FALLIDO`, motivo `sin-intentos`, **no puntuable** mientras P-10 siga pendiente |

Si P-10 aprueba la puntuación parcial, hay dos caminos posibles: que la fórmula lea la cantidad de intentos como métrica (R-7) o subir `versionReglas`.

## B-6. Visibilidad del objetivo (§2.1)

- La vista **pública** incluye el objetivo, en la forma con tildes, **solo si la partida terminó `resuelta`**.
  - Mientras la partida está en curso, al terminar `sin-intentos` y al terminar por tiempo, no contiene el objetivo ni su forma normalizada **en ninguna propiedad del JSON**.
  - La vista pública tampoco muestra el objetivo cuando el cierre por tiempo está pendiente.
- La vista **completa** siempre lo incluye.
- En práctica se aplica la misma visibilidad que en la diaria. La práctica no revela el objetivo al terminar.

## B-7. Intentos (§2.1)

- **Palabras bloqueadas.** Las palabras bloqueadas editorialmente (`content/listas/bloqueadas.tsv`) se aceptan como intento si existen en el léxico. Solo están bloqueadas como objetivos.
- **Tablero.** Muestra cada intento en su forma normalizada, junto con el estado de cada letra: `correcta`, `presente` o `ausente`. El evento guarda la entrada tal como llegó, y el replay vuelve a normalizarla.
- **Cambios en la normalización.** Cualquier cambio en `normalizar`, en el alfabeto admitido o en la evaluación obliga a subir `versionReglas`.

## B-8. Pruebas nuevas (§5.2)

| Id | Caso |
|---|---|
| PO-16 | Tiempo: un intento en `venceEn − 1` se acepta. En `venceEn`, `TIEMPO_AGOTADO` con exactamente un cierre. Después de `resuelta`, `sincronizar` no agrega nada |
| PO-17 | Propiedades con semilla: replay igual a `aplicar` paso a paso, rechazos sin cambios, V-1, V-2, V-5, teclado monótono, evaluación igual a una referencia, como mucho 6 intentos y vista pública sin objetivo salvo en `resuelta` |
| PO-18 | Acción mal formada: `ACCION_INVALIDA` sin cambios |
| PO-19 | Secuencias inválidas: `secuencia` vieja, intento antes de iniciar y después de terminar |
| PO-20 | Léxico distinto: `ERROR_CONTENIDO` al crear. `CONTENIDO_DISTINTO` al reconstruir, también cuando ningún intento cambia de veredicto |
| PO-21 | `practica` se comporta como `diaria`, con otra huella y la misma visibilidad |

**Precisión sobre PO-2.** La prueba recorre el JSON entero de la vista pública y comprueba que ningún valor de cadena ni ninguna clave sea igual al objetivo ni a su forma normalizada. En la vista completa, el objetivo sí aparece.

Se compara por igualdad y no por subcadena, porque una subcadena da falsos positivos: el objetivo `ente` aparece dentro del estado de letra `presente`. Una letra suelta no cuenta como el objetivo, porque el objetivo tiene al menos 4 letras.
