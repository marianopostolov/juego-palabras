# Diccionario de trabajo

1. Obtener RLA-ES (Hunspell `es.dic` + `es.aff`). Hoy: paquete `hunspell-es` de Ubuntu; más adelante, compilado desde https://github.com/sbosio/rla-es para tener variantes regionales.
2. Expandir: `unmunch es.dic es.aff > formas.txt` (paquete `hunspell-tools`).
3. `pip install wordfreq` y `python -I tools/dictionary/build.py formas.txt data/dicc.tsv`.

`data/` está en `.gitignore`: el archivo contiene frecuencias CC BY-SA y no se versiona. Ver `docs/licencias/informe-licencias.md`.
