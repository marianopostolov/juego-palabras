# Informe de E3.2: Palabra oculta

**Fecha:** 2026-12-22 · **Especificación:** E2 v0.6 + `docs/e2-enmiendas-e3.1.md` + `docs/e2-enmiendas-e3.2.md` · **Propuesta aprobada:** `docs/revision/propuesta-e3.2.md` · **Estado:** entregado para revisión. No incluye E3.3 ni ninguna etapa posterior.

## 1. Qué se implementó

- **`crearPalabraOculta(lexico)`.** Devuelve la disciplina con el contrato `ReglasDisciplina` de E3.1. Se registra con `crearNucleo([crearPalabraOculta(lexico)])`.
- **Validación**, en este orden: `ACCION_INVALIDA`, `CARACTERES_INVALIDOS`, `LARGO_INCORRECTO`, `NO_EXISTE` y `REPETIDA`. Ningún rechazo modifica la partida.
- **Normalización de la entrada.**
  - Se recorta, se pasa a NFC y a minúsculas, y otra vez a NFC.
  - Se exige el alfabeto a-z, ñ, á, é, í, ó, ú y ü.
  - Después se aplica `normalizar` (R-11).
- **Evaluación en dos pasadas** (`evaluarLetras`), con los estados `correcta`, `presente` y `ausente`.
- **Teclado acumulado**, que nunca baja de estado.
- **Fin de la partida.**
  - Resuelta: código `INTENTO_CORRECTO`, motivo `resuelta`, puntuable.
  - Sexto fallo: código `INTENTO_FALLIDO`, motivo `sin-intentos`, no puntuable (DP-4).
  - Por tiempo: lo materializa el núcleo, sin cambios.
- **Vista.**
  - La pública muestra el objetivo solo si la partida está `resuelta`. Eso vale también para el cierre pendiente, el fin por tiempo y la práctica (DP-5, DP-6).
  - La completa siempre muestra el objetivo.
  - El tablero muestra la forma normalizada de cada intento (DP-8).
- **Contenido válido** (DP-2): el objetivo tiene que estar en NFC y en minúsculas, usar el alfabeto, tener entre 4 y 7 letras normalizado y existir en el léxico. Además, `lexico.id` y `lexico.huella` tienen que coincidir con el léxico inyectado.
- **Identidad del léxico** (DP-1, opción A).
  - `Lexico.huella`.
  - `ERROR_CONTENIDO` al crear la partida.
  - `CONTENIDO_DISTINTO` al reconstruir, aunque ningún intento cambie de veredicto.
  - Es una verificación de identidad, no un mecanismo antifraude (B-4).
- **Parámetros oficiales:** `duracionMs` 90.000 e `intentos` 6, en `diaria` y en `practica`.
- **Versiones:** reglas 1 y puntuación 1. No hay fórmula registrada, así que `puntosAsegurados` es `null`.

## 2. Archivos

| Archivo | Estado | Qué |
|---|---|---|
| `packages/engine/src/disciplinas/palabra-oculta/index.ts` | Nuevo | Exportaciones |
| `packages/engine/src/disciplinas/palabra-oculta/codigos.ts` | Nuevo | Rechazos, hechos, motivos y estados de letra |
| `packages/engine/src/disciplinas/palabra-oculta/validacion.ts` | Nuevo | Forma de la entrada, alfabeto, acción, contenido y léxico |
| `packages/engine/src/disciplinas/palabra-oculta/reglas.ts` | Nuevo | Disciplina, dos pasadas, teclado y fin |
| `packages/engine/src/disciplinas/palabra-oculta/vista.ts` | Nuevo | Proyección |
| `packages/engine/test/ayuda-po.ts` | Nuevo | Léxico de prueba inventado (DP-9), partidas de ejemplo y evaluación de referencia |
| `packages/engine/test/palabra-oculta.test.ts` | Nuevo | PO-1 a PO-21 y DP-7 |
| `packages/engine/src/lexico/index.ts` | Modificado (+6) | `readonly huella: string` (DP-1) |
| `packages/engine/src/nucleo/tipos.ts` | Modificado (+6) | `verificarEntorno?` opcional en `ReglasDisciplina` (DP-1) |
| `packages/engine/src/nucleo/nucleo.ts` | Modificado (+3) | Paso 6b de `reconstruir`: `CONTENIDO_DISTINTO` si el entorno no coincide (B-4) |
| `packages/engine/test/dependencias.test.ts` | Modificado (+2) | NU-11: regla para `disciplinas/palabra-oculta` |
| `docs/revision/informe-e3.2.md` | Nuevo | Este informe |

No se modificó E1 ni sus pruebas, `contenido/huella`, `package.json`, el README, `data/` ni los contenidos editoriales.

## 3. Desvío respecto de la propuesta

En la regla de NU-11, la propuesta decía que la disciplina usa `nucleo`, `texto` y `lexico`. También necesita **`contenido/huella`**, porque toma su descriptor de `ESQUEMA_1`, igual que la disciplina de prueba de E3.1. `contenido/huella` no depende de nadie, así que no se forma ningún ciclo. Lo consulté antes de commitear y Mariano lo aprobó (2026-12-22).

## 4. Pruebas

| Grupo | Pruebas | Estado |
|---|---|---|
| E1 (validador) | 51 | 51 aprobadas con diccionario; 49 aprobadas y 2 omitidas sin él. Sin cambios |
| `build.py` | 3 | Aprobadas, sin cambios |
| E3.1 (núcleo, huella, NU-11, texto) | 27 | Aprobadas, sin cambios de estado |
| E3.2 (PO-1 a PO-21 y DP-7) | 22 | Aprobadas |
| **Total** | **103** | **Con diccionario: 103 / 0 / 0. Sin diccionario: 101 / 2 / 0** |

Los resultados se leen como aprobadas / omitidas / fallidas. Comparé prueba por prueba, por nombre, la suite anterior (81) contra la actual: ninguna de las 81 cambió de estado y hay 22 nuevas. `tsc` 5.7 en modo estricto sobre `packages/engine/src` no da errores.

**PO-17 (propiedades)** juega 500 partidas con semilla fija. Comprueba:
- el replay contra `aplicar`;
- que los rechazos no modifican la partida;
- V-1, V-2 y V-5;
- que el teclado es monótono;
- la evaluación contra una referencia escrita aparte;
- que nunca hay más de 6 intentos;
- que la vista pública no muestra el objetivo.

Además exige que la muestra tenga al menos 10 partidas de cada final (`resuelta`, `sin-intentos`, `tiempo`) y 10 sin terminar.

**PO-2 y la "no inclusión" del objetivo.** La prueba recorre todas las claves y valores de cadena del JSON y los compara por igualdad con el objetivo y con su forma normalizada. Compara por igualdad y no por subcadena porque la subcadena da falsos positivos: el objetivo `ente` está dentro de `presente` (enmienda B-8).

## 5. Limitaciones

- **La huella del léxico se declara, no se recalcula.** Identifica el léxico, no lo autentica (B-4).
- **El léxico real para el navegador (R-12) no existe.** Las pruebas usan un léxico inventado (DP-9). La integración con datos reales es IN-1 (E3.8).
- **El objetivo es legible en el navegador del prototipo** (R-4). La vista pública solo lo oculta en pantalla.
- **Cualquier cambio en `normalizar`, en el alfabeto o en la evaluación** obliga a subir `versionReglas` (B-7).
- **P-10 sigue pendiente.** El sexto fallo se registra como no puntuable.
