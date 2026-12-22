// Proyección de Palabra oculta (E2 §2.1, enmienda B-6). Nunca modifica el estado.

import type { Visibilidad } from "../../nucleo/index.ts";
import type { EstadoPalabraOculta } from "./reglas.ts";

/**
 * Pública: el objetivo aparece solo si la partida terminó resuelta. En curso, sin intentos o por
 * tiempo (también con el cierre pendiente), ninguna propiedad contiene el objetivo ni su forma
 * normalizada. Completa: siempre lo incluye. Diaria y práctica se ven igual.
 */
export function proyectar(e: EstadoPalabraOculta, visibilidad: Visibilidad) {
  const revelar = visibilidad === "completa" || e.resuelta;
  return {
    largo: Array.from(e.normalizado).length,
    intentosMaximos: e.intentosMaximos,
    intentosRestantes: e.intentosMaximos - e.intentos.length,
    intentos: e.intentos.map((i) => ({ forma: i.forma, letras: i.letras.map((l) => ({ ...l })) })),
    teclado: { ...e.teclado },
    objetivo: revelar ? e.objetivo : null,
  };
}
