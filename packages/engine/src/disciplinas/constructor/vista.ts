// Proyección de Constructor (E2 §2.3, enmienda O-3). Nunca modifica el estado.

import type { Visibilidad } from "../../nucleo/index.ts";
import type { EstadoConstructor } from "./reglas.ts";

/**
 * Pública: panel, central, encontradas (en el orden en que se encontraron) y progreso ("n de total").
 * Nunca: pendientes, fueraDeLista ni su tamaño, ni nada derivado de ellas. Diaria y práctica igual (O-3).
 * Completa (interna): agrega `pendientes`, ordenadas.
 */
export function proyectar(e: EstadoConstructor, visibilidad: Visibilidad) {
  const base = {
    letras: [...e.letras],
    central: e.central,
    encontradas: [...e.encontradas],
    progreso: { encontradas: e.encontradas.length, total: e.lista.length },
  };
  if (visibilidad !== "completa") return base;
  const ya = new Set(e.encontradas);
  return { ...base, pendientes: e.lista.filter((w) => !ya.has(w)) };
}
