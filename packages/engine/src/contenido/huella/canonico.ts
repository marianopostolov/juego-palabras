// Forma canónica y serialización determinista de la huella (E2 §1.8, esquema 1).
// Cada valor se valida contra un descriptor: tipos permitidos, campos exactos, conjuntos
// ordenados y unicidad. Cualquier falla es ErrorContenido y no se calcula ninguna huella.

import { compararCadenas, compararCodigos, tieneSurrogateSuelto } from "./comparar.ts";

export class ErrorContenido extends Error {
  readonly codigo = "ERROR_CONTENIDO";
  readonly ruta: string;
  readonly motivo: string;
  constructor(ruta: string, motivo: string) {
    super(`${ruta || "(raíz)"}: ${motivo}`);
    this.name = "ErrorContenido";
    this.ruta = ruta;
    this.motivo = motivo;
  }
}

export type Descriptor =
  | { readonly t: "cadena"; readonly patron?: RegExp }
  | { readonly t: "entero" }
  | { readonly t: "objeto"; readonly campos: Readonly<Record<string, Descriptor>> }
  /** Lista con orden significativo: se serializa en el orden en que viene. */
  | { readonly t: "lista"; readonly de: Descriptor }
  /**
   * Colección sin orden significativo: se ordena con `orden` (sobre los elementos ya
   * canónicos). Dos elementos que comparan igual son un duplicado: ErrorContenido.
   */
  | { readonly t: "conjunto"; readonly de: Descriptor; readonly orden: (a: any, b: any) => number; readonly empate?: (a: any, b: any) => string };

export type Valor = string | number | Valor[] | { [clave: string]: Valor };

const esObjetoPlano = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);

const tipoDe = (v: unknown) =>
  v === null ? "null" : Array.isArray(v) ? "lista" : typeof v === "number" && !Number.isInteger(v) ? "decimal" : typeof v;

/** Valida `v` contra `d` y devuelve su forma canónica (cadenas en NFC, conjuntos ordenados). */
export function canonizar(v: unknown, d: Descriptor, ruta = ""): Valor {
  switch (d.t) {
    case "cadena": {
      if (typeof v !== "string") throw new ErrorContenido(ruta, `se esperaba cadena y llegó ${tipoDe(v)}`);
      if (tieneSurrogateSuelto(v)) throw new ErrorContenido(ruta, "cadena con surrogates sueltos");
      const n = v.normalize("NFC");
      if (d.patron && !d.patron.test(n)) throw new ErrorContenido(ruta, `formato inválido (${d.patron})`);
      return n;
    }
    case "entero": {
      if (typeof v !== "number" || !Number.isSafeInteger(v)) {
        throw new ErrorContenido(ruta, `se esperaba entero seguro y llegó ${tipoDe(v)}`);
      }
      return Object.is(v, -0) ? 0 : v;
    }
    case "objeto": {
      if (!esObjetoPlano(v)) throw new ErrorContenido(ruta, `se esperaba objeto y llegó ${tipoDe(v)}`);
      const sobrantes = Object.keys(v).filter((k) => !Object.hasOwn(d.campos, k));
      if (sobrantes.length) throw new ErrorContenido(ruta, `campo no previsto en el esquema: ${sobrantes.join(", ")}`);
      const salida: Record<string, Valor> = {};
      for (const k of Object.keys(d.campos)) {
        if (!Object.hasOwn(v, k) || v[k] === undefined) throw new ErrorContenido(ruta, `falta el campo obligatorio "${k}"`);
        salida[k] = canonizar(v[k], d.campos[k], ruta ? `${ruta}.${k}` : k);
      }
      return salida;
    }
    case "lista":
    case "conjunto": {
      if (!Array.isArray(v)) throw new ErrorContenido(ruta, `se esperaba lista y llegó ${tipoDe(v)}`);
      const elementos = v.map((x, i) => canonizar(x, d.de, `${ruta}[${i}]`));
      if (d.t === "lista") return elementos;
      const ordenados = [...elementos].sort(d.orden);
      for (let i = 1; i < ordenados.length; i++) {
        if (d.orden(ordenados[i - 1], ordenados[i]) === 0) {
          throw new ErrorContenido(ruta, d.empate ? d.empate(ordenados[i - 1], ordenados[i]) : `elemento duplicado: ${serializar(ordenados[i])}`);
        }
      }
      return ordenados;
    }
  }
}

/** Escapa una cadena según la regla 5 de la gramática de §1.8 (la cadena ya está en NFC). */
export function escaparCadena(s: string): string {
  let o = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '"') o += '\\"';
    else if (ch === "\\") o += "\\\\";
    else if (c === 0x08) o += "\\b";
    else if (c === 0x09) o += "\\t";
    else if (c === 0x0a) o += "\\n";
    else if (c === 0x0c) o += "\\f";
    else if (c === 0x0d) o += "\\r";
    else if (c < 0x20) o += "\\u" + c.toString(16).padStart(4, "0");
    else o += ch;
  }
  return o + '"';
}

/** Serializa un valor canónico con la gramática de §1.8: sin espacios, claves ordenadas. */
export function serializar(v: Valor): string {
  if (typeof v === "string") return escaparCadena(v);
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return "[" + v.map(serializar).join(",") + "]";
  return "{" + Object.keys(v).sort(compararCodigos).map((k) => escaparCadena(k) + ":" + serializar(v[k])).join(",") + "}";
}

/** Orden de conjuntos de cadenas: el propio valor. */
export const porValor = (a: string, b: string) => compararCadenas(a, b);
/** Orden de conjuntos de objetos por un campo cadena. */
export const porCampo = (campo: string) => (a: any, b: any) => compararCadenas(a[campo], b[campo]);
