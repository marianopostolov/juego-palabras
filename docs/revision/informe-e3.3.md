# Informe de E3.3: Conexiones

**Fecha:** 2026-12-22 · **Especificación:** E2 v0.6 y las enmiendas de E3.1, E3.2 y E3.3 (`docs/e2-enmiendas-e3.3.md`) · **Propuesta aprobada:** `docs/revision/propuesta-e3.3.md` · **Estado:** entregado para revisión. No incluye E3.4 ni ninguna etapa posterior.

## 1. Commits

| Commit | Contenido |
|---|---|
| `cf5cc6d` | **E1:** validador de señuelos (decisión 4 confirmada) |
| `04ca6a2` | **Documentación:** propuesta y enmiendas C-1 a C-8 |
| Este commit | **Implementación de E3.3** |

## 2. Qué se implementó

- **Registro.** La disciplina se crea con `crearConexiones()` y se registra con `crearNucleo([crearConexiones()])`. No usa léxico ni `verificarEntorno`, y no cambia el núcleo.
- **Toque (`{ palabraId }`).** Las verificaciones van en este orden:
  1. `ACCION_INVALIDA`.
  2. `PALABRA_INVALIDA`.
  3. `YA_RESUELTA`.
  4. Desmarcar (`DESMARCADA`) o marcar (`SELECCIONADA`).
  5. Con la 4.ª palabra marcada: `GRUPO_REPETIDO` (rechazo: la 4.ª no se aplica y quedan 3 marcadas), `GRUPO_RESUELTO` (puntuable) o `GRUPO_INCORRECTO` (suma un error y vacía la selección).
- **Fin de la partida.**
  - `completa`: se resuelve el último grupo, puntuable.
  - `sin-vidas`: el 5.º error, con `erroresPermitidos = 4`, no puntuable.
  - Por tiempo: lo cierra el núcleo.
- **Solo resuelven los cuatro grupos declarados** (C-7). CX-24 lo comprueba sobre las 1820 combinaciones posibles: exactamente 4 resuelven. Es una verificación técnica, no una demostración de que la solución sea semánticamente única.
- **Vista pública.** Contiene:
  - la grilla sin resolver, en el orden de `ordenGrilla`, con `{ id, texto, seleccionada }`;
  - los grupos resueltos, con su `nivel` y sus palabras (el nombre de la categoría lo agrega la interfaz, DC-1);
  - los errores, los errores restantes y la selección.

  Nunca incluye grupos pendientes, sus niveles ni a qué grupo pertenece cada palabra.
- **Vista completa.** Agrega `pendientes`. La práctica se ve igual que la diaria (DC-5).
- **Contenido válido** (C-8):
  - 16 palabras y 4 grupos de 4;
  - niveles 1, 2, 3 y 4;
  - textos no vacíos, sin espacios en los bordes y sin repetirse tras normalizar;
  - `id` únicos, cada uno en un solo grupo;
  - `ordenGrilla` con exactamente los 16 `id`.
- **Parámetros oficiales:** `duracionMs` 90.000 y `erroresPermitidos` 4, en `diaria` y en `practica`. Reglas v1 y puntuación v1, sin fórmula: `puntosAsegurados` es `null`.

## 3. Archivos

| Archivo | Commit | Estado |
|---|---|---|
| `tools/content/validator.ts` | `cf5cc6d` | Modificado: 2 errores de señuelos |
| `tools/content/validator.test.ts` | `cf5cc6d` | Modificado: 2 pruebas nuevas. Las 51 existentes no se tocaron |
| `docs/contenido/sistema-editorial.md` | `cf5cc6d` | Modificado: decisión 4 confirmada. El texto original se conserva |
| `docs/e2-enmiendas-e3.3.md` | `04ca6a2` | Nuevo |
| `docs/revision/propuesta-e3.3.md` | `04ca6a2` | Nuevo |
| `packages/engine/src/disciplinas/conexiones/{index,codigos,validacion,reglas,vista}.ts` | Implementación | Nuevos |
| `packages/engine/test/ayuda-cx.ts` | Implementación | Nuevo: tablero de prueba inventado, con `id` igual a la forma normalizada |
| `packages/engine/test/conexiones.test.ts` | Implementación | Nuevo: CX-1 a CX-24 |
| `packages/engine/test/dependencias.test.ts` | Implementación | Modificado (+2): regla NU-11 para `disciplinas/conexiones` (`nucleo`, `texto`, `contenido/huella`) |
| `docs/revision/informe-e3.3.md` | Implementación | Nuevo: este informe |

No se tocaron el núcleo, `lexico`, `contenido/huella`, Palabra oculta, `package.json`, el README, `data/` ni `content/`.

## 4. Pruebas

| Grupo | Pruebas | Estado |
|---|---|---|
| E1 | 51 + 2 nuevas | 53 aprobadas con diccionario; 51 / 2 / 0 sin él. Las 51 originales no cambian |
| `build.py` | 3 | Sin cambios |
| E3.1 | 27 | Sin cambios |
| E3.2 | 22 | Sin cambios |
| E3.3 | 24 (CX-1 a CX-24) | Aprobadas |
| **Total** | **129** | **Con diccionario: 129 / 0 / 0. Sin diccionario: 127 / 2 / 0** |

Los resultados se leen como aprobadas / omitidas / fallidas. Comparé prueba por prueba, por nombre, las 103 anteriores contra la suite actual: ninguna cambió de estado y hay 26 nuevas. `tsc` 5.7 en modo estricto no da errores. La muestra del 04/01 valida con el mismo reporte que antes.

**CX-16 (propiedades)** juega 500 partidas con semilla fija. Comprueba:
- el replay contra `aplicar`;
- que los rechazos no modifican la partida;
- V-1, V-2 y V-5;
- que los errores no bajan;
- que la selección tiene de 0 a 3 palabras;
- que los resueltos son siempre grupos declarados;
- que la vista pública no filtra nada en ningún paso.

Exige al menos 10 partidas `completa`, 10 `sin-vidas`, 10 por tiempo y 10 en curso.

## 5. Limitaciones y pendientes

- **Unicidad semántica.** El motor no puede garantizar que no exista otra agrupación razonable. Eso queda a cargo del proceso editorial y del checklist (C-7).
- **Identificadores.** El `id` igual a la forma normalizada (C-2) lo debe respetar el adaptador de E3.8. El motor exige que los `id` sean únicos, pero no impone esa forma.
- **`ordenGrilla`.** Su generación se define en E3.8 (C-6). El motor no puede detectar una grilla que deje las palabras agrupadas por grupo.
- **Prototipo.** La definición completa está en el navegador (R-4).
- **Pendiente.** P-17 (fórmula de Conexiones).
