// Ayudas de prueba de Constructor (E3.4). Panel inventado para las pruebas: no es contenido del juego.
// `fueraDeLista` imita lo que calculará el adaptador de E3.8 (O-1): incluye un par de enclíticos
// (tomame, anotame) y una palabra "excluida a propósito" (teta), que debe ser indistinguible (O-2).

import { crearConstructor } from "../src/disciplinas/constructor/index.ts";
import { crearNucleo, type Definicion, type Nucleo, type Partida, type Resultado } from "../src/nucleo/index.ts";

export const LETRAS = ["t", "o", "m", "a", "ñ", "n", "e"];
export const CENTRAL = "a";
export const LISTA = ["mano", "mañana", "nata", "tomate", "manta", "antena", "tanto", "mate", "montaña"];
export const ENCLITICOS = ["tomame", "anotame"];
export const BLOQUEADA = "teta";
export const FUERA = ["anota", "meta", "maña", "manto", "atento", ...ENCLITICOS, BLOQUEADA];
/** Formables con el panel, con la central, y que no están en ningún conjunto. */
export const INEXISTENTES = ["tanteo", "manana", "aaaa", "otaño"];

export function contenidoCO(extra: Record<string, unknown> = {}) {
  return { letras: [...LETRAS], central: CENTRAL, lista: [...LISTA], fueraDeLista: [...FUERA], ...extra };
}
export const defCO = (contenido: unknown = contenidoCO()): Definicion => ({ disciplina: "constructor", contenidoId: "co-prueba", contenido });

export const nucleoCO: Nucleo = crearNucleo([crearConstructor()]);
export const T0 = 1_800_000_000_000;
export const DURACION_CO = 60_000;
export const VENCE_CO = T0 + DURACION_CO;
export const PARAMS_CO = { duracionMs: DURACION_CO, largoMinimo: 4 };

export function nuevaCO(contexto = "diaria", def = defCO()): Partida {
  const r = nucleoCO.crearPartida(def, contexto, PARAMS_CO, "co-1");
  if (!r.ok) throw new Error(`crearPartida falló: ${r.codigo} ${r.motivo}`);
  return r.partida;
}
export const iniciadaCO = (contexto = "diaria", def = defCO()) => nucleoCO.iniciar(nuevaCO(contexto, def), T0);

export const enviar = (p: Partida, palabra: unknown, t: number): Resultado =>
  nucleoCO.aplicar(p, { secuencia: p.eventos.length, palabra }, t);

/** Envía las palabras en orden, 1 ms después del último evento; falla si alguna se rechaza. */
export function enviarTodas(p: Partida, palabras: string[]): { partida: Partida; ultimo: Resultado } {
  let q = p;
  let ultimo!: Resultado;
  for (const w of palabras) {
    ultimo = enviar(q, w, (q.eventos.at(-1)?.en ?? T0) + 1);
    if (ultimo.tipo === "RECHAZADA") throw new Error(`"${w}" rechazada: ${ultimo.codigo}`);
    q = ultimo.partida;
  }
  return { partida: q, ultimo };
}
