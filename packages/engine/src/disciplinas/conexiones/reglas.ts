// Reglas de Conexiones (E2 §2.2 y §1.5, con las enmiendas de docs/e2-enmiendas-e3.3.md).
// Determinista (R-1): no lee reloj, contexto ni el significado de las palabras. Solo los cuatro
// grupos declarados se pueden resolver; cualquier otra combinación es un error (C-7).

import { compararCadenas, ESQUEMA_1 } from "../../contenido/huella/index.ts";
import { CONTEXTOS, type Evaluacion, type Parametros, type ReglasDisciplina } from "../../nucleo/index.ts";
import { GRUPOS, HECHOS_CX, MOTIVOS_CX, NOMBRE, POR_GRUPO, RECHAZOS_CX } from "./codigos.ts";
import { palabraIdDe, verificarContenido, type ContenidoConexiones, type Grupo, type Palabra } from "./validacion.ts";
import { proyectar } from "./vista.ts";

export interface EstadoConexiones {
  readonly palabras: readonly Palabra[];
  readonly grupos: readonly Grupo[];
  readonly ordenGrilla: readonly string[];
  /** Ids marcados, en orden de toque (0 a 3). */
  readonly seleccion: readonly string[];
  /** Grupos resueltos, en el orden en que se resolvieron; `ids` ordenados. */
  readonly resueltos: readonly Grupo[];
  /** Conjuntos fallados, cada uno con sus 4 ids ordenados. */
  readonly fallidos: readonly (readonly string[])[];
  readonly errores: number;
  readonly erroresPermitidos: number;
}

/** Parámetros oficiales (E2 §1.4, P-4): iguales en diaria y práctica. */
const OFICIALES: Parametros = { duracionMs: 90_000, erroresPermitidos: 4 };
const parametrosOficiales = (contexto: string): Parametros | null =>
  (CONTEXTOS as readonly string[]).includes(contexto) ? { ...OFICIALES } : null;

const ordenar = (ids: readonly string[]) => [...ids].sort(compararCadenas);
const mismoConjunto = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function crearConexiones(): ReglasDisciplina<EstadoConexiones> {
  return {
    nombre: NOMBRE,
    versionReglasActual: 1,
    versionPuntuacionActual: 1,
    versiones: { 1: { puntuacionCompatible: [1], parametrosOficiales } },
    huella: { 1: ESQUEMA_1[NOMBRE] },
    verificarContenido,
    estadoInicial(c, parametros) {
      const { palabras, grupos, ordenGrilla } = c as ContenidoConexiones;
      return {
        palabras: palabras.map((p) => ({ id: p.id, texto: p.texto })),
        grupos: grupos.map((g) => ({ nivel: g.nivel, ids: ordenar(g.ids) })),
        ordenGrilla: [...ordenGrilla],
        seleccion: [], resueltos: [], fallidos: [], errores: 0,
        erroresPermitidos: parametros.erroresPermitidos,
      };
    },
    evaluar(e, accion): Evaluacion<EstadoConexiones> {
      const id = palabraIdDe(accion);
      if (id === null) return { rechazo: RECHAZOS_CX.ACCION_INVALIDA };
      if (!e.palabras.some((p) => p.id === id)) return { rechazo: RECHAZOS_CX.PALABRA_INVALIDA };
      if (e.resueltos.some((g) => g.ids.includes(id))) return { rechazo: RECHAZOS_CX.YA_RESUELTA };
      if (e.seleccion.includes(id)) {
        return { estado: { ...e, seleccion: e.seleccion.filter((x) => x !== id) }, codigo: HECHOS_CX.DESMARCADA, puntuable: false, finaliza: null };
      }
      if (e.seleccion.length < POR_GRUPO - 1) {
        return { estado: { ...e, seleccion: [...e.seleccion, id] }, codigo: HECHOS_CX.SELECCIONADA, puntuable: false, finaliza: null };
      }
      // 4.ª selección: se confirma en la misma acción.
      const conjunto = ordenar([...e.seleccion, id]);
      if (e.fallidos.some((f) => mismoConjunto(f, conjunto))) return { rechazo: RECHAZOS_CX.GRUPO_REPETIDO };
      const grupo = e.grupos.find((g) => mismoConjunto(g.ids, conjunto));
      if (grupo) {
        const resueltos = [...e.resueltos, { nivel: grupo.nivel, ids: [...grupo.ids] }];
        const finaliza = resueltos.length === GRUPOS ? MOTIVOS_CX.COMPLETA : null;
        return { estado: { ...e, seleccion: [], resueltos }, codigo: HECHOS_CX.GRUPO_RESUELTO, puntuable: true, finaliza };
      }
      const errores = e.errores + 1;
      const finaliza = errores > e.erroresPermitidos ? MOTIVOS_CX.SIN_VIDAS : null;
      return {
        estado: { ...e, seleccion: [], fallidos: [...e.fallidos, conjunto], errores },
        codigo: HECHOS_CX.GRUPO_INCORRECTO, puntuable: false, finaliza,
      };
    },
    proyectar: (e, visibilidad) => proyectar(e, visibilidad),
  };
}
