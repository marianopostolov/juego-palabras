// Ayudas de prueba del núcleo. La "disciplina de prueba" vive solo acá (E2 §5.1): no se
// exporta desde el motor y no es una disciplina del juego.

import { porValor, type DescriptorDisciplina } from "../src/contenido/huella/index.ts";
import { crearNucleo, type Nucleo } from "../src/nucleo/index.ts";
import type { Definicion, Partida, ReglasDisciplina, ReglasPuntuacion } from "../src/nucleo/index.ts";

/** Sumar 1 hasta llegar a la meta. "sumar" puntúa; "nada" no; "rendirse" termina sin puntos. */
export interface EstadoPrueba { meta: number; total: number; nadas: number }

export const DURACION = 10_000;
const oficiales = () => ({ duracionMs: DURACION });

const descriptorPrueba: DescriptorDisciplina = {
  parametros: { t: "objeto", campos: { duracionMs: { t: "entero" } } },
  contenido: { t: "objeto", campos: { meta: { t: "entero" }, etiquetas: { t: "conjunto", de: { t: "cadena" }, orden: porValor } } },
};

export const disciplinaPrueba: ReglasDisciplina<EstadoPrueba> = {
  nombre: "prueba",
  versionReglasActual: 1,
  versionPuntuacionActual: 1,
  versiones: {
    1: { puntuacionCompatible: [1], parametrosOficiales: oficiales },
    2: { puntuacionCompatible: [1], parametrosOficiales: oficiales },
  },
  huella: { 1: descriptorPrueba },
  verificarContenido(c: any) {
    return Number.isSafeInteger(c?.meta) && c.meta >= 1 ? null : "meta debe ser un entero positivo";
  },
  estadoInicial(c: any) {
    return { meta: c.meta, total: 0, nadas: 0 };
  },
  evaluar(e, a: any) {
    if (a?.tipo === "sumar") {
      const total = e.total + 1;
      return { estado: { ...e, total }, codigo: "SUMA", puntuable: true, finaliza: total >= e.meta ? "completa" : null };
    }
    if (a?.tipo === "nada") return { estado: { ...e, nadas: e.nadas + 1 }, codigo: "NADA", puntuable: false, finaliza: null };
    if (a?.tipo === "rendirse") return { estado: e, codigo: "RENDICION", puntuable: false, finaliza: "rendida" };
    return { rechazo: "ACCION_DESCONOCIDA" };
  },
  proyectar(e, visibilidad) {
    // La meta es la "respuesta": la vista pública no la muestra.
    return visibilidad === "completa" ? { total: e.total, nadas: e.nadas, meta: e.meta } : { total: e.total, nadas: e.nadas };
  },
};

/** Puntuación de prueba (no es una fórmula del juego): 1 punto por hecho puntuable. */
export const puntuacionPrueba: ReglasPuntuacion = {
  disciplina: "prueba",
  version: 1,
  asegurados: (_c, eventos) => eventos.filter((e) => e.tipo === "accion" && e.datos.resultado.puntuable).length,
};

/** Núcleo de las pruebas, con la puntuación de prueba registrada. */
export const nucleo: Nucleo = crearNucleo([disciplinaPrueba], [puntuacionPrueba]);
/** Núcleo sin ninguna puntuación registrada (como las disciplinas reales hasta E3.6b). */
export const nucleoSinPuntuacion: Nucleo = crearNucleo([disciplinaPrueba]);

export const T0 = 1_700_000_000_000;
export const VENCE = T0 + DURACION;

export const definicion = (meta = 3): Definicion => ({
  disciplina: "prueba", contenidoId: "prueba-001", contenido: { meta, etiquetas: ["b", "a"] },
});

export function nueva(meta = 3, contexto = "diaria"): Partida {
  const r = nucleo.crearPartida(definicion(meta), contexto, { duracionMs: DURACION }, "partida-1");
  if (!r.ok) throw new Error(`crearPartida falló: ${r.codigo} ${r.motivo}`);
  return r.partida;
}

export const iniciada = (meta = 3, contexto = "diaria") => nucleo.iniciar(nueva(meta, contexto), T0);

/** Acción con la secuencia correcta para la partida. */
export const accion = (p: Partida, tipo: string) => ({ secuencia: p.eventos.length, tipo });

/** Aplica acciones aceptadas en T0+1, T0+2, … y devuelve la partida. */
export function jugar(p: Partida, tipos: string[], desde = T0 + 1): Partida {
  let q = p;
  tipos.forEach((tipo, i) => {
    const r = nucleo.aplicar(q, accion(q, tipo), desde + i);
    if (r.tipo === "RECHAZADA") throw new Error(`rechazada: ${r.codigo}`);
    q = r.partida;
  });
  return q;
}

/** Copia profunda para comparar "antes y después". */
export const foto = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Generador pseudoaleatorio con semilla (mulberry32), sin dependencias. */
export function azar(semilla: number) {
  let s = semilla >>> 0;
  const siguiente = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { real: siguiente, entero: (n: number) => Math.floor(siguiente() * n), elegir: <T>(xs: T[]) => xs[Math.floor(siguiente() * xs.length)] };
}
