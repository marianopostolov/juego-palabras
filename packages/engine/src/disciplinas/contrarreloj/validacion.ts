// Validación de Contrarreloj: forma de la acción, comparación de respuestas y contenido válido
// (enmiendas T-3 y T-4). Una sola normalización para el anagrama: `normalizar` de texto (R-11).

import { normalizar } from "../../texto/index.ts";
import { MINIMO_OPCIONES, TIPOS, type TipoEjercicio } from "./codigos.ts";

export interface Ejercicio {
  readonly tipo: TipoEjercicio;
  /** Lo que se muestra. En el anagrama, las letras desordenadas; en la intrusa, "" (DCR-3). */
  readonly enunciado: string;
  /** Vacía en el anagrama; en el resto, en el orden en que se muestran. */
  readonly opciones: readonly string[];
  readonly respuesta: string;
  /** Entero. La valida la huella; el motor no la usa (queda para métricas y puntuación). */
  readonly dificultad: number;
}

export interface ContenidoContrarreloj {
  readonly ejercicios: readonly Ejercicio[];
}

export interface AccionContrarreloj {
  readonly indice: number;
  readonly respuesta: string;
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nfc = (s: string) => s.normalize("NFC");

/** La acción es exactamente `{ indice: <entero ≥ 0>, respuesta: <cadena> }` (sin `secuencia`, que la consume el núcleo). */
export function accionDe(accion: unknown): AccionContrarreloj | null {
  if (!esObjeto(accion)) return null;
  const claves = Object.keys(accion);
  if (claves.length !== 2 || !Object.hasOwn(accion, "indice") || !Object.hasOwn(accion, "respuesta")) return null;
  const { indice, respuesta } = accion;
  if (typeof indice !== "number" || !Number.isSafeInteger(indice) || indice < 0) return null;
  if (typeof respuesta !== "string") return null;
  return { indice, respuesta };
}

/** Forma que se compara en el anagrama: sin espacios en los bordes; sin mayúsculas, tildes ni diéresis; ñ distinta. */
export const formaAnagrama = (s: string): string => normalizar(s.trim());

/** ¿Las dos formas (ya normalizadas) usan las mismas letras con las mismas cantidades? Cuenta code points. */
export function mismasLetras(a: string, b: string): boolean {
  const cuenta = new Map<string, number>();
  for (const c of a) cuenta.set(c, (cuenta.get(c) ?? 0) + 1);
  for (const c of b) {
    const n = cuenta.get(c);
    if (!n) return false;
    cuenta.set(c, n - 1);
  }
  return [...cuenta.values()].every((n) => n === 0);
}

/** ¿El texto coincide en NFC con alguna opción? (DCR-4: mayúsculas, tildes y espacios importan). */
export const esOpcion = (texto: string, opciones: readonly string[]): boolean => opciones.some((o) => nfc(o) === nfc(texto));
export const igualesNfc = (a: string, b: string): boolean => nfc(a) === nfc(b);

/**
 * Estructura de juego del contenido (T-3). Devuelve un motivo si no es válida.
 * Corre antes que la huella: revisa el tipo solo de los campos que lee y nunca lanza excepciones.
 * `dificultad` y los campos de más los rechaza después la huella (esquema 1).
 */
export function verificarContenido(contenido: unknown): string | null {
  if (!esObjeto(contenido)) return "el contenido no es un objeto";
  const { ejercicios } = contenido;
  if (!Array.isArray(ejercicios)) return "ejercicios no es una lista";
  if (ejercicios.length === 0) return "no hay ejercicios";
  for (let i = 0; i < ejercicios.length; i++) {
    const problema = verificarEjercicio(ejercicios[i], `ejercicios[${i}]`);
    if (problema !== null) return problema;
  }
  return null;
}

function verificarEjercicio(ej: unknown, ruta: string): string | null {
  if (!esObjeto(ej)) return `${ruta} no es un objeto`;
  const { tipo, enunciado, opciones, respuesta } = ej;
  if (typeof tipo !== "string") return `${ruta}.tipo falta o no es una cadena`;
  if (!(TIPOS as readonly string[]).includes(tipo)) return `${ruta}.tipo desconocido: "${tipo}"`;
  if (typeof enunciado !== "string") return `${ruta}.enunciado falta o no es una cadena`;
  if (!Array.isArray(opciones)) return `${ruta}.opciones falta o no es una lista`;
  for (let j = 0; j < opciones.length; j++) {
    if (typeof opciones[j] !== "string") return `${ruta}.opciones[${j}] no es una cadena`;
  }
  if (typeof respuesta !== "string") return `${ruta}.respuesta falta o no es una cadena`;
  const ops = opciones as string[];

  if (tipo === "anagrama") {
    if (ops.length > 0) return `${ruta}: el anagrama no lleva opciones`;
    if (enunciado === "" || respuesta === "") return `${ruta}: el anagrama tiene enunciado o respuesta vacíos`;
    const letras = normalizar(enunciado);
    const solucion = normalizar(respuesta);
    if (!mismasLetras(letras, solucion)) return `${ruta}: las letras del anagrama no forman la respuesta`;
    if (letras === solucion) return `${ruta}: el anagrama no está desordenado`;
    return null;
  }
  if (ops.length < MINIMO_OPCIONES) return `${ruta}.opciones: hay menos de ${MINIMO_OPCIONES} opciones`;
  if (new Set(ops.map(nfc)).size !== ops.length) return `${ruta}.opciones: hay opciones repetidas (en NFC)`;
  if (!esOpcion(respuesta, ops)) return `${ruta}.respuesta no está entre las opciones`;
  if (tipo === "intrusa") {
    if (enunciado !== "") return `${ruta}.enunciado: la intrusa lleva enunciado vacío`;
  } else if (enunciado === "") {
    return `${ruta}.enunciado está vacío`;
  }
  return null;
}
