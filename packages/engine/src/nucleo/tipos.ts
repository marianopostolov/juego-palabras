// Tipos del núcleo (E2 §1.4, §1.5, §4.2). Todo es JSON puro: se puede serializar y volver (NU-9).

import type { DescriptorDisciplina, Huella } from "../contenido/huella/index.ts";

export type Parametros = Readonly<Record<string, number>>;
export type Visibilidad = "publica" | "completa";
export type Ciclo = "no-iniciada" | "en-curso" | "terminada";
export type TipoResultado = "RECHAZADA" | "ACEPTADA_SIN_PUNTOS" | "ACEPTADA_CON_PUNTOS" | "FINALIZADORA";

/** Definición de juego de una disciplina (la arma el adaptador en E3.8). */
export interface Definicion {
  readonly disciplina: string;
  readonly contenidoId: string;
  readonly contenido: unknown;
}

/** Cabecera inmutable (E2 §4.2). La escribe `crearPartida` y nada la modifica. */
export interface Cabecera {
  readonly id: string;
  readonly disciplina: string;
  readonly contexto: string;
  readonly contenidoId: string;
  readonly huella: Huella;
  readonly versionReglas: number;
  readonly versionPuntuacion: number;
  readonly parametros: Parametros;
}

export interface ResultadoRegistrado {
  readonly tipo: Exclude<TipoResultado, "RECHAZADA">;
  readonly codigo: string;
  readonly puntuable: boolean;
}

export type Evento =
  | { readonly secuencia: number; readonly tipo: "inicio"; readonly datos: { readonly iniciadaEn: number; readonly venceEn: number }; readonly en: number }
  | { readonly secuencia: number; readonly tipo: "accion"; readonly datos: { readonly accion: unknown; readonly resultado: ResultadoRegistrado }; readonly en: number }
  | { readonly secuencia: number; readonly tipo: "fin"; readonly datos: { readonly motivo: string }; readonly en: number };

/** Estado derivado de los eventos. Incluye lo que la disciplina necesita del contenido. */
export interface Estado {
  readonly ciclo: Ciclo;
  readonly iniciadaEn: number | null;
  readonly venceEn: number | null;
  readonly motivoFin: string | null;
  readonly disciplina: unknown;
}

/** Partida en memoria: cabecera + eventos + estado derivado. Se guarda cabecera + eventos (+ estado como caché). */
export interface Partida {
  readonly cabecera: Cabecera;
  readonly eventos: readonly Evento[];
  readonly estado: Estado;
}

export interface Cierre {
  readonly secuencia: number;
  readonly en: number;
}

export interface Vista {
  readonly ciclo: Ciclo;
  readonly motivoFin: string | null;
  readonly iniciadaEn: number | null;
  readonly venceEn: number | null;
  readonly tiempoRestanteMs: number;
  /** `secuencia` que debe llevar la próxima acción. */
  readonly secuencia: number;
  /** El cierre por tiempo corresponde pero no está guardado: hay que llamar a `sincronizar`. */
  readonly cierrePendiente: boolean;
  /** Puntos asegurados; null mientras la versión de puntuación no tenga fórmula (enmienda A-5). */
  readonly puntosAsegurados: number | null;
  readonly tablero: unknown;
}

export interface Resultado {
  readonly tipo: TipoResultado;
  readonly codigo: string;
  readonly puntuable: boolean;
  readonly motivoFin?: string;
  readonly cierre?: Cierre;
  readonly partida: Partida;
  readonly vista: Vista;
}

/** Lo que devuelve una disciplina al evaluar una acción. No modifica el estado recibido. */
export type Evaluacion<E> =
  | { readonly rechazo: string }
  | { readonly estado: E; readonly codigo: string; readonly puntuable: boolean; readonly finaliza: string | null };

export interface ContextoEvaluacion {
  readonly parametros: Parametros;
  readonly versionReglas: number;
  readonly contexto: string;
  readonly en: number;
}

/**
 * Fórmula de puntuación de una disciplina y versión (R-7: separada de las reglas). Devuelve los
 * puntos asegurados, un entero entre 0 y 1000. Las fórmulas reales llegan en E3.6b.
 */
export interface ReglasPuntuacion {
  readonly disciplina: string;
  readonly version: number;
  asegurados(cabecera: Cabecera, eventos: readonly Evento[]): number;
}

/** Contrato que cumple cada disciplina (E3.2 a E3.5). El núcleo no importa ninguna. */
export interface ReglasDisciplina<E = unknown> {
  readonly nombre: string;
  readonly versionReglasActual: number;
  readonly versionPuntuacionActual: number;
  /** Por versión de reglas: versiones de puntuación compatibles y parámetros oficiales por contexto. */
  readonly versiones: Readonly<Record<number, {
    readonly puntuacionCompatible: readonly number[];
    readonly parametrosOficiales: (contexto: string) => Parametros | null;
  }>>;
  /** Descriptor de huella por esquema (§1.8). */
  readonly huella: Readonly<Record<number, DescriptorDisciplina>>;
  /** Estructura de juego (cantidades, etc.). Devuelve un motivo si no es válida. */
  verificarContenido(contenido: unknown): string | null;
  /**
   * Opcional. ¿El entorno inyectado en la disciplina (por ejemplo, el léxico) es el que declara el
   * contenido? Devuelve un motivo si no. `reconstruir` lo llama después de la huella y una
   * discrepancia da `CONTENIDO_DISTINTO` (enmienda B-4).
   */
  verificarEntorno?(contenido: unknown): string | null;
  estadoInicial(contenido: unknown, parametros: Parametros, versionReglas: number): E;
  evaluar(estado: E, accion: unknown, ctx: ContextoEvaluacion): Evaluacion<E>;
  proyectar(estado: E, visibilidad: Visibilidad, ciclo: Ciclo): unknown;
}
