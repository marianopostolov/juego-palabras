# Informe de licencias: diccionario, frecuencias y contenido

**Versión:** 0.1 · **Fecha:** 2026-12-19 · **Estado:** para revisión de Mariano.

> **Aviso:** esto es un análisis técnico de licencias, no asesoramiento legal. Antes de cobrar dinero o publicar en tiendas conviene que un abogado lo revise. Hasta la beta cerrada, el riesgo es bajo.

Marcas: (seguro) = lo dice la fuente citada · (probable) = mi interpretación · (adivinando) = sin evidencia firme.

---

## 1. Conclusión en cinco líneas

1. **Diccionario de validación: RLA-ES**, eligiendo su licencia **MPL**. Permite uso comercial (seguro). Es la base de los diccionarios de LibreOffice.
2. **Frecuencias: wordfreq**, con datos bajo **CC BY-SA 4.0** (seguro). Se usan **solo dentro de nuestras herramientas** para ordenar y elegir palabras. Nunca se publican ni se mandan al navegador, para no arrastrar la obligación de compartir bajo la misma licencia (probable).
3. **Definiciones: propias.** Las escribe Claude desde cero y las revisás vos. No se copian de la RAE (sin licencia abierta) ni de Wikcionario (CC BY-SA). Según los términos de Anthropic, los resultados que genera Claude son tuyos (seguro).
4. **Relaciones entre palabras (asociaciones, intrusa): WordNet español del MCR 3.0, CC BY 3.0.** Uso comercial permitido con atribución (seguro). Es opcional, como fuente de ideas.
5. **Descartados:** FreeLing (AGPL: obligaría a publicar el código del servidor), listas de frecuencia y corpus de la RAE (sin licencia de reutilización) y FrequencyWords (CC BY-SA, basada en subtítulos de origen dudoso).

## 2. Fuentes evaluadas

| Fuente | Qué aporta | Licencia | ¿Uso comercial? | Obligaciones | Decisión |
|---|---|---|---|---|---|
| [RLA-ES](https://github.com/sbosio/rla-es) (Hunspell es) | Palabras válidas con conjugaciones, plurales y femeninos; variantes regionales | GPL-3+ **o** LGPL-3+ **o** MPL-1.1+, a elección ([licencia](https://github.com/sbosio/rla-es/blob/master/LICENSE.md)) (seguro) | Sí | Con MPL: si se distribuye el archivo modificado, se publica bajo MPL con aviso. Usado solo en el servidor no hay distribución (probable) | **Usar** |
| [wordfreq](https://github.com/rspeer/wordfreq) | Frecuencia de uso por palabra | Código Apache 2.0; datos CC BY-SA 4.0 + términos de Google Books Ngrams (seguro) | Sí | Atribución; lo derivado que se publique, bajo CC BY-SA | **Usar solo internamente.** Datos congelados en ~2021; el autor no los va a actualizar (seguro) |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords) | Frecuencias según subtítulos | Código MIT; contenido CC BY-SA 4.0 (seguro) | Sí, con condiciones | Igual que wordfreq | Descartar (redundante y de origen dudoso) |
| [Spanish WordNet (MCR 3.0)](https://talp.cs.upc.edu/content/spanish-and-catalan-wordnets-0.html) | Sinónimos y relaciones semánticas | CC BY 3.0 (seguro) | Sí | Atribución | **Usar opcional** para ideas de Contrarreloj |
| [FreeLing](https://nlp.lsi.upc.edu/freeling/node/12) | Lematizador y diccionario morfológico | AGPL para sus datos y código salvo excepciones ([COPYING](https://github.com/TALP-UPC/FreeLing/blob/master/COPYING)) (seguro) | Sí, pero con AGPL | AGPL alcanza el uso en red: habría que publicar el código del servidor (probable) | **Descartar** |
| RAE: DLE, [CREA](https://www.rae.es/banco-de-datos/crea), CORPES | Definiciones y frecuencias de referencia | Sin licencia abierta de reutilización (probable) | No sin permiso | — | **No copiar.** Consultarlo a mano para verificar está bien |
| Wikcionario | Definiciones y flexiones | CC BY-SA 4.0 (seguro) | Sí, con condiciones | Atribución y compartir igual | No copiar definiciones; solo como referencia |
| Contenido generado por Claude | Definiciones, categorías, ejercicios | Términos de Anthropic: "you own the Outputs" ([soporte](https://support.claude.com/en/articles/12326764-can-i-use-my)) (seguro) | Sí | No usarlo para entrenar modelos competidores | **Usar**, siempre con tu revisión |

## 3. Lo que encontré al probar el diccionario de verdad

Armé un diccionario de trabajo con RLA-ES y wordfreq para medir la muestra. No es la versión final.

- **Tamaño:** 1.071.587 formas expandidas, que quedan en 852.779 sin tildes. Con frecuencia ≥ 3,0 (escala Zipf) quedan 27.752; con ≥ 2,5, 47.677.
- **Trae formas con pronombres pegados** ("llámame", "dándome", "métete"). El brief dice "flexiones gramaticales válidas", pero no aclara si cuentan. **Decisión tuya.**
- **El paquete de Ubuntu no trae variantes regionales reales:** `es_AR` apunta al diccionario genérico `es_ES`. Para tener variantes de verdad hay que compilar RLA-ES desde su repositorio. No bloquea nada ahora.
- **Las listas de frecuencia mezclan nombres propios en minúscula** (mateo, celia, pepe, callao) **y palabras vulgares** (polla, pete, mamada). Sin una lista de bloqueo y revisión humana, aparecerían como soluciones. Por eso existe `content/listas/bloqueadas.tsv`, y el validador obliga a decidir cada palabra frecuente.
- **Palabras que solo se distinguen por la tilde** ("cortes" y "cortés"): el validador las rechaza como objetivo de Palabra oculta. Como intento del jugador, cualquiera de las dos vale.

## 4. Cómo se respetan las licencias en cada etapa

| Etapa | Qué viaja al navegador | Riesgo de licencia |
|---|---|---|
| E4-E5 (sin servidor) | El contenido del día (nuestro) y una lista de validación derivada de RLA-ES | Se distribuye un derivado de RLA-ES: se publica bajo MPL con aviso y atribución en la pantalla "Créditos". No viajan frecuencias |
| E6+ (con servidor) | Solo el contenido sin respuestas | Prácticamente ninguno: los diccionarios quedan en el servidor |

**Los datos derivados no se versionan en el repo.** El diccionario se genera con `tools/dictionary/build.py` y se guarda fuera de git. Así no queda una copia de datos CC BY-SA mezclada con el código.

## 5. Marcas

"Wordle", "Connections" y "Spelling Bee" son marcas del New York Times (probable). Las mecánicas no se pueden registrar, pero los nombres y el aspecto sí. En el juego, la web y los textos se usan solo nombres propios (Palabra oculta, Conexiones, Constructor, Contrarreloj o los que elijas). La palabra "Conexiones" es genérica, pero conviene confirmarlo cuando se elija el nombre final (adivinando).

## 6. Pendiente antes de una versión pública comercial

- Revisión legal de este informe (costo a cotizar; no hace falta para la beta).
- Pantalla de créditos y licencias: RLA-ES (MPL), WordNet MCR (CC BY) si se usa, wordfreq (atribución).
- Compilar RLA-ES con variantes regionales reales.
