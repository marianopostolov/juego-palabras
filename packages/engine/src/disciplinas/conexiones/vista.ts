// Proyección de Conexiones (E2 §2.2, enmiendas C-1 y C-5). Nunca modifica el estado.

import type { Visibilidad } from "../../nucleo/index.ts";
import type { EstadoConexiones } from "./reglas.ts";

/**
 * Pública: grilla sin resolver en el orden de `ordenGrilla`, grupos resueltos con su `nivel` (la
 * interfaz pone el nombre, C-1), errores y selección. Nunca: grupos pendientes, su nivel ni la
 * pertenencia de una palabra sin resolver. Completa: agrega `pendientes`. Diaria y práctica igual.
 */
export function proyectar(e: EstadoConexiones, visibilidad: Visibilidad) {
  const texto = new Map(e.palabras.map((p) => [p.id, p.texto]));
  const resueltas = new Set(e.resueltos.flatMap((g) => g.ids));
  const seleccion = new Set(e.seleccion);
  const base = {
    grilla: e.ordenGrilla.filter((id) => !resueltas.has(id)).map((id) => ({ id, texto: texto.get(id)!, seleccionada: seleccion.has(id) })),
    resueltos: e.resueltos.map((g) => ({ nivel: g.nivel, palabras: g.ids.map((id) => ({ id, texto: texto.get(id)! })) })),
    errores: e.errores,
    erroresRestantes: Math.max(0, e.erroresPermitidos - e.errores),
    seleccion: [...e.seleccion],
  };
  if (visibilidad !== "completa") return base;
  const resueltosNivel = new Set(e.resueltos.map((g) => g.nivel));
  return { ...base, pendientes: e.grupos.filter((g) => !resueltosNivel.has(g.nivel)).map((g) => ({ nivel: g.nivel, ids: [...g.ids] })) };
}
