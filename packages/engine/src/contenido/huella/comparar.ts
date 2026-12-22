// Comparación de cadenas de la huella (E2 §1.8): orden de los bytes UTF-8 de la cadena en NFC,
// que es el orden de puntos de código Unicode. No usar sort() por defecto, `<` ni localeCompare.

/** Compara dos cadenas ya normalizadas a NFC por puntos de código. Negativo si a va antes. */
export function compararCodigos(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/** Comparación de §1.8: normaliza las dos a NFC y compara por puntos de código. */
export function compararCadenas(a: string, b: string): number {
  return compararCodigos(a.normalize("NFC"), b.normalize("NFC"));
}

/** ¿Tiene la cadena surrogates sueltos (UTF-16 mal formado)? */
export function tieneSurrogateSuelto(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { i++; continue; }
      return true;
    }
    if (c >= 0xdc00 && c <= 0xdfff) return true;
  }
  return false;
}
