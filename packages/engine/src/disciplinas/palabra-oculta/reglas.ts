// Reglas de Palabra oculta (E2 §2.1 y §1.5, con las enmiendas de docs/e2-enmiendas-e3.2.md).
// Determinista (R-1): no lee reloj ni contexto; el léxico llega al crear la disciplina.

import { ESQUEMA_1 } from "../../contenido/huella/index.ts";
import type { Lexico } from "../../lexico/index.ts";
import { CONTEXTOS, type Evaluacion, type Parametros, type ReglasDisciplina } from "../../nucleo/index.ts";
import { normalizar } from "../../texto/index.ts";
import { HECHOS_PO, MOTIVOS_PO, NOMBRE, RECHAZOS_PO, type EstadoLetra } from "./codigos.ts";
import { enAlfabeto, formaEntrada, largo, palabraDe, verificarContenido, verificarLexico } from "./validacion.ts";
import { proyectar } from "./vista.ts";

export interface LetraEvaluada { readonly letra: string; readonly estado: EstadoLetra }
export interface Intento { readonly forma: string; readonly letras: readonly LetraEvaluada[] }

export interface EstadoPalabraOculta {
  /** Forma con tildes (la de la definición). */
  readonly objetivo: string;
  readonly normalizado: string;
  readonly intentosMaximos: number;
  readonly intentos: readonly Intento[];
  readonly teclado: Readonly<Record<string, EstadoLetra>>;
  readonly resuelta: boolean;
}

/** Parámetros oficiales (E2 §1.4): iguales en diaria y práctica. */
const OFICIALES: Parametros = { duracionMs: 90_000, intentos: 6 };
const parametrosOficiales = (contexto: string): Parametros | null =>
  (CONTEXTOS as readonly string[]).includes(contexto) ? { ...OFICIALES } : null;

const RANGO: Record<EstadoLetra, number> = { correcta: 2, presente: 1, ausente: 0 };

/** Dos pasadas (E2 §2.1): primero las correctas; después las presentes hasta agotar cada letra del objetivo. */
export function evaluarLetras(intento: string, objetivo: string): LetraEvaluada[] {
  const g = Array.from(intento);
  const o = Array.from(objetivo);
  const estados: EstadoLetra[] = g.map((c, i) => (c === o[i] ? "correcta" : "ausente"));
  const quedan = new Map<string, number>();
  o.forEach((c, i) => { if (g[i] !== c) quedan.set(c, (quedan.get(c) ?? 0) + 1); });
  g.forEach((c, i) => {
    if (estados[i] === "correcta") return;
    const n = quedan.get(c) ?? 0;
    if (n > 0) { estados[i] = "presente"; quedan.set(c, n - 1); }
  });
  return g.map((letra, i) => ({ letra, estado: estados[i] }));
}

/** Teclado acumulado: una letra nunca baja de estado (PO-11). */
function acumular(teclado: Readonly<Record<string, EstadoLetra>>, letras: readonly LetraEvaluada[]) {
  const t: Record<string, EstadoLetra> = { ...teclado };
  for (const { letra, estado } of letras) {
    if (t[letra] === undefined || RANGO[estado] > RANGO[t[letra]]) t[letra] = estado;
  }
  return t;
}

/** Palabra oculta con su léxico inyectado (enmienda B-4). */
export function crearPalabraOculta(lexico: Lexico): ReglasDisciplina<EstadoPalabraOculta> {
  return {
    nombre: NOMBRE,
    versionReglasActual: 1,
    versionPuntuacionActual: 1,
    versiones: { 1: { puntuacionCompatible: [1], parametrosOficiales } },
    huella: { 1: ESQUEMA_1[NOMBRE] },
    verificarContenido: (c) => verificarContenido(c, lexico),
    verificarEntorno: (c) => verificarLexico(c, lexico),
    estadoInicial(c, parametros) {
      const objetivo = (c as { objetivo: string }).objetivo;
      return { objetivo, normalizado: normalizar(objetivo), intentosMaximos: parametros.intentos, intentos: [], teclado: {}, resuelta: false };
    },
    evaluar(e, accion): Evaluacion<EstadoPalabraOculta> {
      const palabra = palabraDe(accion);
      if (palabra === null) return { rechazo: RECHAZOS_PO.ACCION_INVALIDA };
      const entrada = formaEntrada(palabra);
      if (!enAlfabeto(entrada)) return { rechazo: RECHAZOS_PO.CARACTERES_INVALIDOS };
      const forma = normalizar(entrada);
      if (largo(forma) !== largo(e.normalizado)) return { rechazo: RECHAZOS_PO.LARGO_INCORRECTO };
      if (!lexico.existe(forma)) return { rechazo: RECHAZOS_PO.NO_EXISTE };
      if (e.intentos.some((i) => i.forma === forma)) return { rechazo: RECHAZOS_PO.REPETIDA };

      const letras = evaluarLetras(forma, e.normalizado);
      const resuelta = forma === e.normalizado;
      const estado: EstadoPalabraOculta = {
        ...e,
        intentos: [...e.intentos, { forma, letras }],
        teclado: acumular(e.teclado, letras),
        resuelta,
      };
      if (resuelta) return { estado, codigo: HECHOS_PO.INTENTO_CORRECTO, puntuable: true, finaliza: MOTIVOS_PO.RESUELTA };
      // 6.º fallo: no puntuable mientras P-10 siga pendiente (enmienda B-5).
      const finaliza = estado.intentos.length >= e.intentosMaximos ? MOTIVOS_PO.SIN_INTENTOS : null;
      return { estado, codigo: HECHOS_PO.INTENTO_FALLIDO, puntuable: false, finaliza };
    },
    proyectar: (e, visibilidad) => proyectar(e, visibilidad),
  };
}
