// Validación de Conexiones: forma de la acción y contenido válido (CX-11, enmiendas C-2 y C-8).

import { normalizar } from "../../texto/index.ts";
import { GRUPOS, PALABRAS, POR_GRUPO } from "./codigos.ts";

export interface Palabra { readonly id: string; readonly texto: string }
export interface Grupo { readonly nivel: number; readonly ids: readonly string[] }
export interface ContenidoConexiones {
  readonly palabras: readonly Palabra[];
  readonly grupos: readonly Grupo[];
  readonly ordenGrilla: readonly string[];
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const cadenaNoVacia = (v: unknown): v is string => typeof v === "string" && v !== "";

/** La acción es exactamente `{ palabraId: <cadena> }` (sin `secuencia`, que la consume el núcleo). */
export function palabraIdDe(accion: unknown): string | null {
  if (!esObjeto(accion)) return null;
  const claves = Object.keys(accion);
  if (claves.length !== 1 || claves[0] !== "palabraId") return null;
  return typeof accion.palabraId === "string" ? accion.palabraId : null;
}

/** Estructura de juego del contenido. Devuelve un motivo si no es válida. Tolera entradas mal formadas. */
export function verificarContenido(contenido: unknown): string | null {
  if (!esObjeto(contenido)) return "el contenido no es un objeto";
  const { palabras, grupos, ordenGrilla } = contenido;
  if (!Array.isArray(palabras) || palabras.length !== PALABRAS) return `debe haber exactamente ${PALABRAS} palabras`;
  const ids = new Set<string>();
  const normalizadas = new Set<string>();
  for (const p of palabras) {
    if (!esObjeto(p) || !cadenaNoVacia(p.id)) return "cada palabra necesita un id no vacío";
    if (!cadenaNoVacia(p.texto) || p.texto !== p.texto.trim()) return `la palabra "${String(p.id)}" necesita un texto no vacío y sin espacios en los bordes`;
    if (ids.has(p.id)) return `id repetido: "${p.id}"`;
    ids.add(p.id);
    const n = normalizar(p.texto);
    if (normalizadas.has(n)) return `dos textos iguales tras normalizar: "${n}"`;
    normalizadas.add(n);
  }
  if (!Array.isArray(grupos) || grupos.length !== GRUPOS) return `debe haber exactamente ${GRUPOS} grupos`;
  const niveles = new Set<number>();
  const enGrupos = new Set<string>();
  for (const g of grupos) {
    if (!esObjeto(g) || !Array.isArray(g.ids) || g.ids.length !== POR_GRUPO) return `cada grupo debe tener ${POR_GRUPO} palabras`;
    if (!Number.isSafeInteger(g.nivel) || (g.nivel as number) < 1 || (g.nivel as number) > GRUPOS) return "los niveles deben ser 1, 2, 3 y 4";
    niveles.add(g.nivel as number);
    for (const id of g.ids) {
      if (typeof id !== "string" || !ids.has(id)) return `el grupo de nivel ${g.nivel} tiene un id que no está en palabras`;
      if (enGrupos.has(id)) return `el id "${id}" aparece en más de un grupo`;
      enGrupos.add(id);
    }
  }
  if (niveles.size !== GRUPOS) return "los niveles deben ser 1, 2, 3 y 4, sin repetir";
  if (!Array.isArray(ordenGrilla) || ordenGrilla.length !== PALABRAS || new Set(ordenGrilla).size !== PALABRAS
    || ordenGrilla.some((id) => typeof id !== "string" || !ids.has(id))) {
    return "ordenGrilla debe contener exactamente los 16 id";
  }
  return null;
}
