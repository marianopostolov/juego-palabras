// Validación de Palabra oculta: forma de la entrada, alfabeto y contenido (E2 §2.1, enmiendas B-3 y B-5).

import type { Lexico } from "../../lexico/index.ts";
import { normalizar } from "../../texto/index.ts";

/** Caracteres admitidos después de pasar a NFC y a minúsculas: a-z, ñ, vocales con tilde y ü. */
const ALFABETO = /^[a-zñáéíóúü]+$/;

export const LARGO_MINIMO = 4;
export const LARGO_MAXIMO = 7;

/** Cantidad de letras (puntos de código), no de unidades UTF-16. */
export const largo = (s: string): number => Array.from(s).length;

/** Lo que escribió el jugador, sin espacios en los bordes, en NFC y en minúsculas. */
export function formaEntrada(palabra: string): string {
  return palabra.trim().normalize("NFC").toLowerCase().normalize("NFC");
}

export const enAlfabeto = (s: string): boolean => ALFABETO.test(s);

/** La acción es exactamente `{ palabra: <cadena> }` (sin `secuencia`, que la consume el núcleo). */
export function palabraDe(accion: unknown): string | null {
  if (typeof accion !== "object" || accion === null || Array.isArray(accion)) return null;
  const claves = Object.keys(accion);
  if (claves.length !== 1 || claves[0] !== "palabra") return null;
  const p = (accion as { palabra: unknown }).palabra;
  return typeof p === "string" ? p : null;
}

/** ¿El léxico inyectado es el que declara el contenido? Identidad, no autenticidad (B-4). */
export function verificarLexico(contenido: unknown, lexico: Lexico): string | null {
  const l = (contenido as { lexico?: { id?: unknown; huella?: unknown } } | null)?.lexico;
  if (typeof l !== "object" || l === null) return "falta lexico";
  if (l.id !== lexico.id) return `el léxico inyectado es "${lexico.id}" y el contenido declara "${String(l.id)}"`;
  if (l.huella !== lexico.huella) return `la huella del léxico inyectado (${lexico.huella}) no es la declarada (${String(l.huella)})`;
  return null;
}

/** Estructura de juego del contenido (PO-12 con la enmienda B-3). Devuelve un motivo si no es válida. */
export function verificarContenido(contenido: unknown, lexico: Lexico): string | null {
  if (typeof contenido !== "object" || contenido === null) return "el contenido no es un objeto";
  const objetivo = (contenido as { objetivo?: unknown }).objetivo;
  if (typeof objetivo !== "string" || objetivo === "") return "el objetivo debe ser una cadena no vacía";
  if (objetivo !== objetivo.normalize("NFC")) return "el objetivo no está en NFC";
  if (objetivo !== objetivo.toLowerCase()) return "el objetivo no está en minúsculas";
  if (!enAlfabeto(objetivo)) return "el objetivo tiene caracteres fuera del alfabeto";
  const n = normalizar(objetivo);
  if (largo(n) < LARGO_MINIMO || largo(n) > LARGO_MAXIMO) {
    return `el objetivo tiene ${largo(n)} letras; debe tener entre ${LARGO_MINIMO} y ${LARGO_MAXIMO}`;
  }
  const l = verificarLexico(contenido, lexico);
  if (l !== null) return l;
  if (!lexico.existe(n)) return `el objetivo "${n}" no existe en el léxico`;
  return null;
}
