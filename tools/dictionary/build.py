# Genera el diccionario de trabajo: forma_normalizada<TAB>formas<TAB>frecuencia_zipf
# Uso: python -I tools/dictionary/build.py <formas_expandidas.txt> <salida.tsv>
# Entrada: salida de `unmunch es.dic es.aff` (RLA-ES, licencia MPL).
# Frecuencias: wordfreq (datos CC BY-SA 4.0). La salida NO se versiona ni se publica.
# norm() y preparar() no dependen de wordfreq: las prueba tools/dictionary/build.test.ts.
import sys, unicodedata

ALFABETO = set('abcdefghijklmnñopqrstuvwxyz')

def norm(w):
    w = unicodedata.normalize('NFC', w).lower().replace('ñ','\x00')  # NFC primero: una ñ en NFD (n + U+0303) no debe perder la tilde
    w = ''.join(c for c in unicodedata.normalize('NFD', w) if unicodedata.category(c) != 'Mn')
    return w.replace('\x00','ñ')

def preparar(linea):
    """(forma, normalizada) si la línea entra al diccionario; None si se descarta.
    La forma pasa a NFC ANTES del filtro: en NFD las marcas combinantes (U+0301, U+0303…)
    no son alfabéticas, e isalpha() descartaría la palabra entera."""
    w = unicodedata.normalize('NFC', linea.strip())
    if not w or not w.isalpha(): return None
    if w[0].isupper(): return None       # nombres propios / siglas
    n = norm(w)
    if not all(c in ALFABETO for c in n): return None
    return w, n

def main(src, out):
    from wordfreq import zipf_frequency
    seen = {}
    for line in open(src, encoding='utf-8'):
        r = preparar(line)
        if r is None: continue
        w, n = r
        seen.setdefault(n, set()).add(w)
    with open(out,'w',encoding='utf-8') as f:
        for n, forms in seen.items():
            z = max(zipf_frequency(x,'es') for x in forms)
            f.write(f"{n}\t{'|'.join(sorted(forms))}\t{z:.2f}\n")
    print(len(seen))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
