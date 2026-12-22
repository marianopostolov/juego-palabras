// Huella de la definición (R-14, E2 §1.8). Se calcula al crear la partida, se guarda en la
// cabecera y `reconstruir` la recalcula para compararla con la original.

import { canonizar, ErrorContenido, serializar, type Descriptor } from "./canonico.ts";
import { compararCodigos, tieneSurrogateSuelto } from "./comparar.ts";
import { fnv1a64Texto } from "./fnv1a.ts";
import { ESQUEMA_1, type DescriptorDisciplina } from "./esquema1.ts";

export const ALGORITMO = "fnv1a-64";
export const ESQUEMA_ACTUAL = 1;

export interface Huella {
  readonly algoritmo: string;
  readonly esquema: number;
  readonly valor: string;
}

/** Lo que entra en la huella: campos de la cabecera más el contenido de la definición. */
export interface EntradaHuella {
  readonly contexto: string;
  readonly disciplina: string;
  readonly versionReglas: number;
  readonly parametros: unknown;
  readonly contenido: unknown;
}

/** Algoritmos y esquemas que este motor sabe calcular. */
export function huellaConocida(algoritmo: string, esquema: number): boolean {
  return algoritmo === ALGORITMO && esquema === 1;
}

/**
 * Texto canónico de la entrada (§1.8). `descriptor` es el de la disciplina para el esquema;
 * por defecto, el del esquema 1. Lanza ErrorContenido si la entrada no cumple el esquema.
 */
export function textoCanonico(entrada: EntradaHuella, descriptor?: DescriptorDisciplina): string {
  const d = descriptor ?? ESQUEMA_1[entrada.disciplina];
  if (!d) throw new ErrorContenido("disciplina", `disciplina sin esquema de huella: ${String(entrada.disciplina)}`);
  const raiz: Descriptor = {
    t: "objeto",
    campos: {
      esquema: { t: "entero" },
      contexto: { t: "cadena" },
      disciplina: { t: "cadena" },
      versionReglas: { t: "entero" },
      parametros: d.parametros,
      contenido: d.contenido,
    },
  };
  const canonico = canonizar({ esquema: ESQUEMA_ACTUAL, ...entrada }, raiz) as Record<string, any>;
  d.verificar?.(canonico.contenido);
  return serializar(canonico);
}

/** Huella de la entrada con el algoritmo y el esquema actuales. Lanza ErrorContenido. */
export function calcularHuella(entrada: EntradaHuella, descriptor?: DescriptorDisciplina): Huella {
  return { algoritmo: ALGORITMO, esquema: ESQUEMA_ACTUAL, valor: fnv1a64Texto(textoCanonico(entrada, descriptor)) };
}

/** Huella del léxico (§1.8): formas en NFC, sin repetidos, ordenadas, unidas por \n, sin salto final. */
export function huellaLexico(formas: Iterable<string>): string {
  const unicas = new Set<string>();
  for (const f of formas) {
    if (typeof f !== "string" || tieneSurrogateSuelto(f)) throw new ErrorContenido("lexico", "forma inválida");
    unicas.add(f.normalize("NFC"));
  }
  return fnv1a64Texto([...unicas].sort(compararCodigos).join("\n"));
}
