# Genera el diccionario de trabajo: forma_normalizada<TAB>formas<TAB>frecuencia_zipf
# Uso: python -I tools/dictionary/build.py <formas_expandidas.txt> <salida.tsv>
# Entrada: salida de `unmunch es.dic es.aff` (RLA-ES, licencia MPL).
# Frecuencias: wordfreq (datos CC BY-SA 4.0). La salida NO se versiona ni se publica.
import sys, unicodedata, json
from wordfreq import zipf_frequency
src, out = sys.argv[1], sys.argv[2]
def norm(w):
    w = unicodedata.normalize('NFC', w).lower().replace('ñ','\x00')  # NFC primero: una ñ en NFD (n + U+0303) no debe perder la tilde
    w = ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn')
    return w.replace('\x00','ñ')
seen = {}
for line in open(src, encoding='utf-8'):
    w = line.strip()
    if not w or not w.isalpha(): continue
    if w[0].isupper(): continue          # nombres propios / siglas
    n = norm(w)
    if not all(c in 'abcdefghijklmnñopqrstuvwxyz' for c in n): continue
    seen.setdefault(n, set()).add(w)
with open(out,'w',encoding='utf-8') as f:
    for n, forms in seen.items():
        z = max(zipf_frequency(x,'es') for x in forms)
        f.write(f"{n}\t{'|'.join(sorted(forms))}\t{z:.2f}\n")
print(len(seen))
