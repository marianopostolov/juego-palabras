// Proyección de Contrarreloj (enmienda T-7: DCR-1, DCR-6 y DCR-9). Nunca modifica el estado.

import type { Ciclo, Visibilidad } from "../../nucleo/index.ts";
import type { TipoEjercicio } from "./codigos.ts";
import type { EstadoContrarreloj } from "./reglas.ts";

export interface EjercicioVisible {
  /** Índice del ejercicio disponible, desde 0. */
  readonly indice: number;
  readonly tipo: TipoEjercicio;
  readonly enunciado: string;
  readonly opciones: readonly string[];
}

export interface TableroPublico {
  /** null salvo con ciclo "en-curso" (DCR-9). El índice como `number | null`: `actual?.indice ?? null`. */
  readonly actual: EjercicioVisible | null;
  readonly aciertos: number;
  readonly fallos: number;
  readonly total: number;
}

export interface TableroCompleto extends TableroPublico {
  readonly respuestas: readonly string[];
}

/**
 * Pública: el ejercicio actual sin su respuesta ni su dificultad, y los contadores.
 * Decide por el `ciclo` que recibe y no por `estado.actual`: antes de iniciar, al terminar y con la
 * partida vencida sin sincronizar (el núcleo pasa el ciclo ya sincronizado), `actual` es null.
 * Nunca muestra respuestas ni lo que respondió el jugador. Diaria y práctica igual (DCR-1).
 * Completa (interna): agrega `respuestas`.
 */
export function proyectar(e: EstadoContrarreloj, visibilidad: Visibilidad, ciclo: Ciclo): TableroPublico | TableroCompleto {
  const ej = ciclo === "en-curso" ? e.ejercicios[e.actual] : undefined;
  const actual: EjercicioVisible | null = ej
    ? { indice: e.actual, tipo: ej.tipo, enunciado: ej.enunciado, opciones: [...ej.opciones] }
    : null;
  const aciertos = e.resultados.filter((r) => r).length;
  const base: TableroPublico = { actual, aciertos, fallos: e.resultados.length - aciertos, total: e.ejercicios.length };
  if (visibilidad !== "completa") return base;
  return { ...base, respuestas: e.ejercicios.map((x) => x.respuesta) };
}
