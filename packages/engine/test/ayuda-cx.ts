// Ayudas de prueba de Conexiones (E3.3). Tablero inventado para las pruebas: no es contenido del
// juego. El id de cada palabra es su forma normalizada (enmienda C-2).

import { crearConexiones } from "../src/disciplinas/conexiones/index.ts";
import { crearNucleo, type Definicion, type Nucleo, type Partida, type Resultado } from "../src/nucleo/index.ts";
import { normalizar } from "../src/texto/index.ts";

/** Cuatro grupos por nivel. Señuelo: ORO y MERCURIO "parecen" metales, pero solo hay dos en el tablero. */
export const TEXTOS: Record<number, string[]> = {
  1: ["ROJO", "AZUL", "VERDE", "GRIS"],
  2: ["PERRO", "GATO", "LORO", "PEZ"],
  3: ["ORO", "COPA", "ESPADA", "BASTO"],
  4: ["MARTE", "VENUS", "SATURNO", "MERCURIO"],
};
export const id = (texto: string) => normalizar(texto);
export const GRUPO = (nivel: number) => TEXTOS[nivel].map(id);
/** Orden de grilla fijo e intercalado (no agrupa por grupo). */
export const ORDEN = [0, 1, 2, 3].flatMap((i) => [1, 2, 3, 4].map((n) => id(TEXTOS[n][(i + n) % 4])));

export function contenidoCX(extra: Record<string, unknown> = {}) {
  return {
    palabras: Object.values(TEXTOS).flat().map((t) => ({ id: id(t), texto: t })),
    grupos: [1, 2, 3, 4].map((nivel) => ({ nivel, ids: GRUPO(nivel) })),
    ordenGrilla: [...ORDEN],
    ...extra,
  };
}

export const defCX = (contenido: unknown = contenidoCX()): Definicion => ({ disciplina: "conexiones", contenidoId: "cx-prueba", contenido });

export const nucleoCX: Nucleo = crearNucleo([crearConexiones()]);
export const T0 = 1_800_000_000_000;
export const DURACION_CX = 90_000;
export const VENCE_CX = T0 + DURACION_CX;
export const PARAMS_CX = { duracionMs: DURACION_CX, erroresPermitidos: 4 };

export function nuevaCX(contexto = "diaria", def = defCX()): Partida {
  const r = nucleoCX.crearPartida(def, contexto, PARAMS_CX, "cx-1");
  if (!r.ok) throw new Error(`crearPartida falló: ${r.codigo} ${r.motivo}`);
  return r.partida;
}
export const iniciadaCX = (contexto = "diaria", def = defCX()) => nucleoCX.iniciar(nuevaCX(contexto, def), T0);

export const tocar = (p: Partida, palabraId: unknown, t: number): Resultado =>
  nucleoCX.aplicar(p, { secuencia: p.eventos.length, palabraId }, t);

/** Toca los ids en orden, 1 ms después del último evento; falla si alguno se rechaza. */
export function tocarTodos(p: Partida, ids: string[]): { partida: Partida; ultimo: Resultado } {
  let q = p;
  let ultimo!: Resultado;
  for (const x of ids) {
    ultimo = tocar(q, x, (q.eventos.at(-1)?.en ?? T0) + 1);
    if (ultimo.tipo === "RECHAZADA") throw new Error(`toque a "${x}" rechazado: ${ultimo.codigo}`);
    q = ultimo.partida;
  }
  return { partida: q, ultimo };
}

/** Cuatro combinaciones incorrectas distintas (una palabra de cada grupo). */
export const INCORRECTOS = [0, 1, 2, 3, 0].map((k, j) => [1, 2, 3, 4].map((n) => GRUPO(n)[(k + n * (j === 4 ? 2 : 1)) % 4]));

/** Todas las claves y valores de cadena y números de un JSON (recorrido completo). */
export function hojasDe(v: unknown, salida: unknown[] = []): unknown[] {
  if (Array.isArray(v)) v.forEach((x) => hojasDe(x, salida));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { salida.push(k); hojasDe(x, salida); }
  else salida.push(v);
  return salida;
}
