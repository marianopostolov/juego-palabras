// Ayudas de prueba de Palabra oculta (E3.2). Léxico de prueba inventado en memoria (DP-9):
// no es el diccionario real ni contenido del juego.

import { huellaLexico } from "../src/contenido/huella/index.ts";
import { crearPalabraOculta } from "../src/disciplinas/palabra-oculta/index.ts";
import type { Lexico } from "../src/lexico/index.ts";
import { crearNucleo, type Definicion, type Nucleo, type Partida, type Resultado } from "../src/nucleo/index.ts";
import { normalizar } from "../src/texto/index.ts";

/** Formas escritas (con tildes) del léxico de prueba. */
export const FORMAS = [
  // 4 letras
  "años", "anos", "caño", "cano", "mesa", "masa", "misa",
  // 5 letras
  "perro", "pesar", "lleno", "llama", "polla", "pasar", "piano", "papel", "perla", "plaza",
  // 6 letras
  "camión", "camino", "cambio", "cortes", "cortés", "cartón", "cartas", "dámelo", "mañana", "pingüe", "agüero",
  // 7 letras
  "cigüeña", "camisas",
];

/** Léxico de prueba: busca por forma normalizada. Su huella se calcula con `huellaLexico`. */
export function lexicoDe(formas: readonly string[], id = "lexico-prueba", huella?: string): Lexico {
  const mapa = new Map<string, string[]>();
  for (const f of formas) {
    const n = normalizar(f);
    mapa.set(n, [...(mapa.get(n) ?? []), f.normalize("NFC")]);
  }
  return {
    id,
    huella: huella ?? huellaLexico(formas),
    existe: (n) => mapa.has(n),
    formas: (n) => mapa.get(n) ?? [],
  };
}

export const LEXICO = lexicoDe(FORMAS);
export const nucleoPO: Nucleo = crearNucleo([crearPalabraOculta(LEXICO)]);

export const T0 = 1_800_000_000_000;
export const DURACION_PO = 90_000;
export const VENCE_PO = T0 + DURACION_PO;
export const PARAMS = { duracionMs: DURACION_PO, intentos: 6 };

export function defPO(objetivo: string, lexico: Pick<Lexico, "id" | "huella"> = LEXICO, extra: Record<string, unknown> = {}): Definicion {
  return {
    disciplina: "palabra-oculta",
    contenidoId: `po-${objetivo}`,
    contenido: { objetivo, lexico: { id: lexico.id, huella: lexico.huella }, ...extra },
  };
}

export function nuevaPO(objetivo = "camión", contexto = "diaria", n: Nucleo = nucleoPO, def = defPO(objetivo)): Partida {
  const r = n.crearPartida(def, contexto, PARAMS, "po-1");
  if (!r.ok) throw new Error(`crearPartida falló: ${r.codigo} ${r.motivo}`);
  return r.partida;
}

export const iniciadaPO = (objetivo = "camión", contexto = "diaria", n: Nucleo = nucleoPO) => n.iniciar(nuevaPO(objetivo, contexto, n), T0);

export const intentar = (p: Partida, palabra: unknown, t: number, n: Nucleo = nucleoPO): Resultado =>
  n.aplicar(p, { secuencia: p.eventos.length, palabra }, t);

/** Juega intentos aceptados en T0+1000, T0+2000, …; falla si alguno se rechaza. */
export function jugarPO(p: Partida, palabras: string[], n: Nucleo = nucleoPO): { partida: Partida; ultimo: Resultado } {
  let q = p;
  let ultimo!: Resultado;
  palabras.forEach((w, i) => {
    ultimo = intentar(q, w, T0 + 1000 * (i + 1), n);
    if (ultimo.tipo === "RECHAZADA") throw new Error(`"${w}" rechazada: ${ultimo.codigo}`);
    q = ultimo.partida;
  });
  return { partida: q, ultimo };
}

/** Todas las claves y valores de cadena de un JSON, recorrido completo. */
export function cadenasDe(v: unknown, salida: string[] = []): string[] {
  if (typeof v === "string") salida.push(v);
  else if (Array.isArray(v)) v.forEach((x) => cadenasDe(x, salida));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { salida.push(k); cadenasDe(x, salida); }
  return salida;
}

/** Evaluación de referencia, escrita aparte y de otra manera (conteo por letra) para comparar. */
export function referencia(intento: string, objetivo: string): string[] {
  const g = Array.from(intento), o = Array.from(objetivo);
  const res = g.map(() => "ausente");
  const usado = o.map(() => false);
  for (let i = 0; i < g.length; i++) if (g[i] === o[i]) { res[i] = "correcta"; usado[i] = true; }
  for (let i = 0; i < g.length; i++) {
    if (res[i] === "correcta") continue;
    const j = o.findIndex((c, k) => !usado[k] && c === g[i] && g[k] !== o[k]);
    if (j >= 0) { res[i] = "presente"; usado[j] = true; }
  }
  return res;
}
