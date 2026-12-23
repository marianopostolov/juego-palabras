// Ayudas de prueba de Contrarreloj (E3.5). Ejercicios inventados para las pruebas: no son contenido del juego.
// Tienen los 4 tipos, un anagrama con ñ (araña), un anagrama con alternativa (amor/roma) y dos opciones que
// solo difieren en la tilde (PAPA/PAPÁ, DCR-4).

import { crearContrarreloj } from "../src/disciplinas/contrarreloj/index.ts";
import { crearNucleo, type Definicion, type Nucleo, type Partida, type Resultado } from "../src/nucleo/index.ts";

export interface EjercicioPrueba { tipo: string; enunciado: string; opciones: string[]; respuesta: string; dificultad: number }

export function ejerciciosCR(): EjercicioPrueba[] {
  return [
    { tipo: "anagrama", enunciado: "JANARAN", opciones: [], respuesta: "naranja", dificultad: 1 },
    { tipo: "intrusa", enunciado: "", opciones: ["PERRO", "GATO", "MESA", "LORO"], respuesta: "MESA", dificultad: 1 },
    { tipo: "definicion", enunciado: "Instrumento que mide el tiempo", opciones: ["RELOJ", "BRÚJULA", "MAPA"], respuesta: "RELOJ", dificultad: 2 },
    { tipo: "anagrama", enunciado: "ÑARAA", opciones: [], respuesta: "araña", dificultad: 2 },
    { tipo: "asociacion", enunciado: "Mar, arena, sol", opciones: ["PLAYA", "NIEVE", "MONTAÑA"], respuesta: "PLAYA", dificultad: 3 },
    { tipo: "definicion", enunciado: "Padre, en lenguaje familiar", opciones: ["PAPA", "PAPÁ", "MAMÁ"], respuesta: "PAPÁ", dificultad: 3 },
    { tipo: "anagrama", enunciado: "RAMO", opciones: [], respuesta: "amor", dificultad: 4 },
  ];
}
export const RESPUESTAS = ejerciciosCR().map((e) => e.respuesta);
export const TOTAL = RESPUESTAS.length;
/** Explicaciones de las fuentes (E1). No pueden llegar al motor (K-1): sirven para comprobar que no aparecen. */
export const EXPLICACIONES = ["Los demás son animales"];

export const contenidoCR = (ejercicios: unknown[] = ejerciciosCR()) => ({ ejercicios });
export const defCR = (contenido: unknown = contenidoCR()): Definicion => ({ disciplina: "contrarreloj", contenidoId: "cr-prueba", contenido });

export const nucleoCR: Nucleo = crearNucleo([crearContrarreloj()]);
export const T0 = 1_900_000_000_000;
export const DURACION_CR = 60_000;
export const VENCE_CR = T0 + DURACION_CR;
export const PARAMS_CR = { duracionMs: DURACION_CR };

export function nuevaCR(contexto = "diaria", def = defCR()): Partida {
  const r = nucleoCR.crearPartida(def, contexto, PARAMS_CR, "cr-1");
  if (!r.ok) throw new Error(`crearPartida falló: ${r.codigo} ${r.motivo}`);
  return r.partida;
}
export const iniciadaCR = (contexto = "diaria", def = defCR()) => nucleoCR.iniciar(nuevaCR(contexto, def), T0);

/** Índice actual interno de la partida. */
export const indiceDe = (p: Partida) => (p.estado.disciplina as { actual: number }).actual;

export const responder = (p: Partida, indice: unknown, respuesta: unknown, t: number): Resultado =>
  nucleoCR.aplicar(p, { secuencia: p.eventos.length, indice, respuesta }, t);

/** Responde el ejercicio actual. */
export const responderActual = (p: Partida, respuesta: unknown, t: number) => responder(p, indiceDe(p), respuesta, t);

/** Un fallo válido para el ejercicio i: otra opción, o las letras sin cambios en el anagrama (DCR-7). */
export function falloPara(i: number): string {
  const e = ejerciciosCR()[i];
  return e.tipo === "anagrama" ? e.enunciado : e.opciones.find((o) => o !== e.respuesta)!;
}

/** Responde en orden, 1 ms después del último evento; falla si alguna se rechaza. */
export function responderTodas(p: Partida, respuestas: string[]): { partida: Partida; ultimo: Resultado } {
  let q = p;
  let ultimo!: Resultado;
  for (const w of respuestas) {
    ultimo = responderActual(q, w, (q.eventos.at(-1)?.en ?? T0) + 1);
    if (ultimo.tipo === "RECHAZADA") throw new Error(`"${w}" rechazada: ${ultimo.codigo}`);
    q = ultimo.partida;
  }
  return { partida: q, ultimo };
}

/** Partida en el ejercicio i, con los anteriores acertados. */
export const enEjercicio = (i: number, contexto = "diaria") => responderTodas(iniciadaCR(contexto), RESPUESTAS.slice(0, i)).partida;
