# Juego de palabras (nombre provisorio)

Juego web mobile-first con una sesión diaria de cuatro disciplinas: Palabra oculta, Conexiones, Constructor y Contrarreloj.

**Estado:** E0-E1 (bases, licencias y sistema editorial). Todavía no hay código de juego.

## Estructura

```
packages/engine/   Reglas de las 4 disciplinas, TypeScript puro (E3)
apps/web/          Interfaz React + Vite (E4)
content/
  schema/          Tipos del contenido y transiciones de estado
  dias/AAAA-MM-DD/ Un archivo por disciplina y día
  borradores/      Contenido en preparación (incluye un ejemplo con errores a propósito)
  listas/          Palabras bloqueadas y otras listas editoriales
  config.json      Umbrales editoriales (frecuencias, cantidades, ventanas)
tools/
  dictionary/      Generación del diccionario de trabajo (fuera de git)
  content/         Validador editorial
docs/              Decisiones, licencias, sistema editorial
```

## Requisitos

- Node 22.6 o superior.
- Para generar el diccionario: Python 3, `hunspell-tools` y `wordfreq` (ver `tools/dictionary/README.md`).

## Validar contenido

```bash
npm run content:validate   # necesita data/dicc.tsv (ver tools/dictionary/README.md)
```

Sale con código 1 si hay errores y con 2 si falta el diccionario. Los avisos no bloquean, pero alguien los tiene que leer.

## Pruebas

```bash
npm test
```

26 pruebas del validador con un diccionario inventado (`tools/content/fixtures/`). Las 2 de integración con el diccionario real se saltean si `data/dicc.tsv` no existe.

## Qué NO está en el repo, a propósito

`data/` (diccionario generado con RLA-ES + frecuencias de wordfreq, CC BY-SA). Se regenera con `tools/dictionary/build.py`. Una prueba falla si aparece un archivo de datos no permitido o de más de 200 KB.

## Principios

- Las reglas del juego no dependen de la interfaz ni de ningún proveedor.
- El contenido pasa por borrador → en-revision → aprobado (persona) → programado → usado.
- Ningún servicio pago se incorpora sin aprobación previa.
- Ver `docs/decisiones.md`.
