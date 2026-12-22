// Validación de Constructor: forma de la acción, forma comparable y contenido válido (CO-9, enmiendas O-4 y O-6).

import { normalizar } from "../../texto/index.ts";
import { LARGO_MINIMO, LETRAS_PANEL } from "./codigos.ts";

export interface ContenidoConstructor {
  readonly letras: readonly string[];
  readonly central: string;
  readonly lista: readonly string[];
  readonly fueraDeLista: readonly string[];
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const LETRA = /^[a-zñ]$/u;

/** La acción es exactamente `{ palabra: <cadena> }` (sin `secuencia`, que la consume el núcleo). */
export function palabraDe(accion: unknown): string | null {
  if (!esObjeto(accion)) return null;
  const claves = Object.keys(accion);
  if (claves.length !== 1 || claves[0] !== "palabra") return null;
  return typeof accion.palabra === "string" ? accion.palabra : null;
}

/** Forma que se compara (O-4): sin espacios en los bordes; sin mayúsculas, tildes ni diéresis; ñ distinta. */
export const formaComparable = (palabra: string): string => normalizar(palabra.trim());

/** Largo en letras (code points), así la ñ cuenta 1. */
export const largo = (w: string): number => Array.from(w).length;

/** ¿Usa solo letras del panel? (pueden repetirse). */
export const usaPanel = (w: string, panel: ReadonlySet<string>): boolean => Array.from(w).every((c) => panel.has(c));

/** Estructura de juego del contenido (O-6). Devuelve un motivo si no es válida. Tolera entradas mal formadas. */
export function verificarContenido(contenido: unknown): string | null {
  if (!esObjeto(contenido)) return "el contenido no es un objeto";
  const { letras, central, lista, fueraDeLista } = contenido;
  if (!Array.isArray(letras) || letras.length !== LETRAS_PANEL) return `el panel debe tener exactamente ${LETRAS_PANEL} letras`;
  for (const l of letras) {
    if (typeof l !== "string" || !LETRA.test(l)) return `"${String(l)}" no es una letra normalizada del panel`;
  }
  const panel = new Set<string>(letras);
  if (panel.size !== LETRAS_PANEL) return "el panel tiene letras repetidas";
  if (typeof central !== "string" || !panel.has(central)) return "la letra central no está en el panel";
  if (!Array.isArray(lista) || lista.length === 0) return "la lista no puede estar vacía";
  if (!Array.isArray(fueraDeLista)) return "fueraDeLista debe ser una lista";
  const enLista = new Set<string>();
  for (const [nombre, palabras] of [["lista", lista], ["fueraDeLista", fueraDeLista]] as const) {
    for (const w of palabras) {
      if (typeof w !== "string" || normalizar(w) !== w) return `en ${nombre}, "${String(w)}" no está normalizada`;
      if (largo(w) < LARGO_MINIMO) return `en ${nombre}, "${w}" tiene menos de ${LARGO_MINIMO} letras`;
      if (!w.includes(central)) return `en ${nombre}, "${w}" no contiene la letra central`;
      if (!usaPanel(w, panel)) return `en ${nombre}, "${w}" usa letras fuera del panel`;
      if (nombre === "lista") enLista.add(w);
      else if (enLista.has(w)) return `"${w}" está en lista y en fueraDeLista`;
    }
  }
  return null;
}
