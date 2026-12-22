// Validador editorial: lógica pura, sin archivos ni consola.
// La línea de comandos está en validate.ts y las pruebas en validator.test.ts.
// Errores = bloquean el paso a "en-revision" o "programado". Avisos = decide una persona.

import { TRANSICIONES, type Desafio, type Disciplina, type Estado } from "../../content/schema/types.ts";
import { normalizar } from "../../packages/engine/src/texto/index.ts";

export type Hallazgo = { nivel: "ERROR" | "AVISO"; id: string; msg: string };
export type Diccionario = Map<string, { formas: string[]; z: number }>;

export interface ConfigEditorial {
  frecuencia_minima_competitiva: number;
  frecuencia_minima_constructor: number;
  frecuencia_alternativa_anagrama: number;
  palabra_oculta_largo: [number, number];
  palabra_oculta_ventana_repeticion_dias: number;
  constructor_soluciones: [number, number];   // fuera de este rango: error
  constructor_objetivo: [number, number];     // fuera de este rango: aviso (objetivo editorial)
  constructor_margen_revision_manual: number; // palabras hasta este margen bajo el umbral: aviso para revisión manual
  contrarreloj_minimo_ejercicios: number;
  dias_de_colchon_minimo: number;
}

/** Palabras ya usadas en producción. Ver content/historial/registro.json. */
export interface Registro {
  /** Primer día cubierto por el registro (AAAA-MM-DD), o null si todavía no hay historial. */
  desde: string | null;
  entradas: { fecha: string; disciplina: Disciplina; palabra: string; id?: string }[];
}

export interface Opciones {
  /** Fecha de hoy en UTC (AAAA-MM-DD). */
  hoy: string;
  /** Historial de palabras usadas. null o ausente = no hay historial disponible. */
  registro?: Registro | null;
  /** Todo el contenido conocido (incluye los desafíos a validar, como los mismos objetos). */
  contexto?: Desafio<any>[];
  /** Fecha de la carpeta content/dias/AAAA-MM-DD de la que salió cada desafío, si corresponde. */
  carpeta?: WeakMap<object, string>;
}

// R-11 (E2): normalizar vive en el motor y el validador la usa desde ahí (una sola definición).
export { normalizar };

/** Lee el TSV del diccionario: forma_normalizada \t formas|separadas \t frecuencia_zipf */
export function parsearDiccionario(tsv: string): Diccionario {
  const dic: Diccionario = new Map();
  for (const l of tsv.split(/\r?\n/)) {
    if (!l || l.startsWith("#")) continue;
    const [n, f, z] = l.split("\t");
    dic.set(n, { formas: f.split("|"), z: Number(z) });
  }
  return dic;
}

/** Lee la lista de bloqueadas: palabra \t motivo \t nota */
export function parsearBloqueadas(tsv: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const l of tsv.split(/\r?\n/)) {
    if (!l || l.startsWith("#")) continue;
    const [p, motivo] = l.split("\t");
    m.set(p, motivo);
  }
  return m;
}

// ---------- Fechas (siempre UTC, formato AAAA-MM-DD) ----------
export function fechaValida(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d));
  return t.getUTCFullYear() === a && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
const dia = (s: string) => Date.parse(s + "T00:00:00Z") / 86_400_000;
export const diasEntre = (a: string, b: string) => Math.round(dia(b) - dia(a));
export const sumarDias = (s: string, n: number) =>
  new Date((dia(s) + n) * 86_400_000).toISOString().slice(0, 10);

const clave = (w: string) => [...w].sort().join("");
const NO_PERSONAS = ["claude", "validador"];

export function validar(
  desafios: Desafio<any>[],
  dic: Diccionario,
  bloqueadas: Map<string, string>,
  cfg: ConfigEditorial,
  op: Opciones,
): Hallazgo[] {
  const H: Hallazgo[] = [];
  const err = (id: string, msg: string) => H.push({ nivel: "ERROR", id, msg });
  const aviso = (id: string, msg: string) => H.push({ nivel: "AVISO", id, msg });
  const contexto = [...new Set([...(op.contexto ?? []), ...desafios])];

  const porAnagrama = new Map<string, string[]>();
  for (const n of dic.keys()) {
    const k = clave(n);
    (porAnagrama.get(k) ?? porAnagrama.set(k, []).get(k)!).push(n);
  }

  // ---------- Ids únicos (punto 7) ----------
  const cuenta = new Map<string, number>();
  for (const d of contexto) if (d.id) cuenta.set(d.id, (cuenta.get(d.id) ?? 0) + 1);
  const duplicadosReportados = new Set<string>();
  for (const d of desafios)
    if ((cuenta.get(d.id) ?? 0) > 1 && !duplicadosReportados.has(d.id)) {
      duplicadosReportados.add(d.id);
      err(d.id, `id duplicado: aparece ${cuenta.get(d.id)} veces en el contenido`);
    }

  // ---------- Reglas comunes ----------
  function comunes(d: Desafio<any>): boolean {
    let ok = true;
    for (const k of ["id", "disciplina", "estado", "historial", "revisiones", "payload"])
      if ((d as any)[k] === undefined) { err(d.id ?? "?", `falta el campo "${k}"`); ok = false; }
    if (!ok) return false;
    let prev: Estado | null = null;
    for (const c of d.historial) {
      if (prev && !TRANSICIONES[prev].includes(c.a)) err(d.id, `transición no permitida: ${prev} → ${c.a}`);
      if (c.a === "aprobado" && NO_PERSONAS.includes(c.por))
        err(d.id, `"${c.por}" no puede aprobar: la aprobación es humana`);
      prev = c.a;
    }
    if (prev !== d.estado) err(d.id, `el estado (${d.estado}) no coincide con el último del historial (${prev})`);
    const aprobadoHumano = d.revisiones.some((r) => r.resultado === "aprobado" && !NO_PERSONAS.includes(r.por));
    if (["aprobado", "programado", "usado"].includes(d.estado) && !aprobadoHumano)
      err(d.id, `está "${d.estado}" sin una revisión humana aprobada`);
    fechas(d);
    return true;
  }

  // ---------- Fechas (punto 8) ----------
  function fechas(d: Desafio<any>) {
    const f = d.fecha_programada;
    const carpeta = op.carpeta?.get(d);
    if (f === null || f === undefined) {
      if (d.estado === "programado" || d.estado === "usado") err(d.id, `está "${d.estado}" sin fecha`);
      if (carpeta) err(d.id, `está en la carpeta ${carpeta} pero no tiene fecha_programada`);
      return;
    }
    if (!fechaValida(f)) return err(d.id, `fecha_programada inválida: "${f}" (se espera AAAA-MM-DD real, en UTC)`);
    if (carpeta && carpeta !== f) err(d.id, `fecha_programada ${f} no coincide con la carpeta ${carpeta}`);
    const delta = diasEntre(op.hoy, f); // > 0: futura
    if (d.estado === "programado" && delta < 0)
      err(d.id, `programado para ${f}, que ya pasó: debería estar "usado"`);
    else if (d.estado === "usado" && delta > 0)
      err(d.id, `marcado "usado" con fecha futura (${f})`);
    else if (["borrador", "en-revision", "aprobado"].includes(d.estado) && delta < 0)
      aviso(d.id, `la fecha ${f} ya pasó y el desafío nunca se programó`);
  }

  // ---------- Palabra oculta ----------
  function palabraOculta(d: Desafio<any>) {
    const { objetivo, mostrar } = d.payload;
    const n = normalizar(objetivo);
    const e = dic.get(n);
    const [min, max] = cfg.palabra_oculta_largo;
    if (n !== objetivo) err(d.id, `"objetivo" debe estar normalizado ("${n}")`);
    if (n.length < min || n.length > max) err(d.id, `largo ${n.length} fuera de ${min}-${max}`);
    if (bloqueadas.has(n)) err(d.id, `"${n}" está bloqueada (${bloqueadas.get(n)})`);
    if (normalizar(mostrar) !== n) err(d.id, `"mostrar" no corresponde al objetivo`);
    repeticion(d, n);
    if (!e) return err(d.id, `"${n}" no está en el diccionario`);
    if (e.z < cfg.frecuencia_minima_competitiva)
      err(d.id, `"${n}" es poco frecuente (${e.z} < ${cfg.frecuencia_minima_competitiva})`);
    if (e.formas.length > 1) err(d.id, `"${n}" tiene varias formas (${e.formas.join(" / ")}): ambigua al mostrar`);
  }

  // ---------- No repetición en la ventana (punto 5) ----------
  function repeticion(d: Desafio<any>, palabra: string) {
    const V = cfg.palabra_oculta_ventana_repeticion_dias;
    const conocidas: { fecha: string; origen: string }[] = [];
    for (const r of op.registro?.entradas ?? [])
      if (r.disciplina === "palabra-oculta" && normalizar(r.palabra) === palabra && fechaValida(r.fecha))
        conocidas.push({ fecha: r.fecha, origen: `registro${r.id ? " (" + r.id + ")" : ""}` });
    for (const o of contexto)
      if (o !== d && o.disciplina === "palabra-oculta" && o.estado !== "rechazado"
        && fechaValida(o.fecha_programada) && normalizar(o.payload?.objetivo ?? "") === palabra)
        conocidas.push({ fecha: o.fecha_programada!, origen: `${o.id} (${o.estado})` });

    const f = d.fecha_programada;
    if (!fechaValida(f)) {
      for (const c of conocidas) aviso(d.id, `"${palabra}" ya está usada o programada el ${c.fecha} [${c.origen}]`);
      aviso(d.id, "sin fecha: la no repetición se verifica de nuevo al programarlo");
    } else {
      for (const c of conocidas) {
        const n = Math.abs(diasEntre(c.fecha, f));
        if (n < V) err(d.id, `"${palabra}" se repite a ${n} días (${c.fecha}, ${c.origen}); mínimo ${V}`);
      }
    }
    // ¿Alcanza el historial para afirmar que no hay repetición?
    const inicioVentana = fechaValida(f) ? sumarDias(f, -V) : null;
    const desde = op.registro?.desde ?? null;
    if (!op.registro || !fechaValida(desde))
      aviso(d.id, `no se puede verificar la no repetición en ${V} días: no hay historial de palabras usadas`);
    else if (inicioVentana && desde > inicioVentana)
      aviso(d.id, `no repetición verificada solo desde ${desde}; faltan ${diasEntre(inicioVentana, desde)} días de historial para cubrir ${V}`);
  }

  // ---------- Conexiones ----------
  function conexiones(d: Desafio<any>) {
    const { grupos, senuelos_declarados } = d.payload;
    if (grupos.length !== 4) err(d.id, `hay ${grupos.length} grupos, deben ser 4`);
    if (grupos.some((g: any) => g.palabras.length !== 4)) err(d.id, "cada grupo debe tener 4 palabras");
    const todas: string[] = grupos.flatMap((g: any) => g.palabras.map(normalizar));
    if (new Set(todas).size !== todas.length) err(d.id, "hay palabras repetidas (tras normalizar)");
    const niveles = grupos.map((g: any) => g.nivel).sort().join();
    if (niveles !== "1,2,3,4") err(d.id, "los niveles deben ser 1, 2, 3 y 4");
    for (const w of todas) if (bloqueadas.has(w)) err(d.id, `"${w}" está bloqueada`);
    if (!senuelos_declarados?.length)
      aviso(d.id, "no declara señuelos: la ambigüedad solo la puede descartar una persona");
    // Decisión 4 (confirmada por Mariano, 2026-12-22): cada señuelo es una palabra del tablero y está justificado.
    const tablero = new Set(todas);
    for (const s of senuelos_declarados ?? []) {
      const palabra = typeof s?.palabra === "string" ? s.palabra : "";
      if (!tablero.has(normalizar(palabra))) err(d.id, `el señuelo "${palabra}" no es una palabra del tablero`);
      const texto = (v: unknown) => typeof v === "string" && v.trim() !== "";
      if (!texto(s?.podria_parecer) || !texto(s?.por_que_no))
        err(d.id, `el señuelo "${palabra}" no tiene justificación (podria_parecer y por_que_no)`);
    }
  }

  // ---------- Constructor ----------
  function constructor(d: Desafio<any>) {
    const { letras, central, soluciones, excluidas } = d.payload;
    const L = new Set<string>(letras);
    const usaPanel = (w: string) => [...w].every((c) => L.has(c));
    if (L.size !== 7 || letras.length !== 7) err(d.id, "deben ser 7 letras distintas");
    if (!L.has(central)) err(d.id, "la letra central no está entre las 7");
    const [min, max] = cfg.constructor_soluciones;
    const [oMin, oMax] = cfg.constructor_objetivo;
    const sol = new Set<string>(soluciones);
    if (sol.size !== soluciones.length) err(d.id, "soluciones repetidas");
    for (const w of sol) {
      if (w.length < 4) err(d.id, `"${w}" tiene menos de 4 letras`);
      if (!w.includes(central)) err(d.id, `"${w}" no lleva la letra central "${central}"`);
      if (!usaPanel(w)) err(d.id, `"${w}" usa letras fuera del panel`);
      if (!dic.has(w)) err(d.id, `"${w}" no está en el diccionario`);
      if (bloqueadas.has(w)) err(d.id, `"${w}" está bloqueada`);
    }
    if (sol.size < min || sol.size > max) err(d.id, `${sol.size} soluciones, fuera del rango admitido ${min}-${max}`);
    else if (sol.size < oMin || sol.size > oMax)
      aviso(d.id, `${sol.size} soluciones, fuera del objetivo editorial ${oMin}-${oMax}`);

    const excl = new Set<string>(excluidas.map((x: any) => x.palabra));
    const U = cfg.frecuencia_minima_constructor;
    const posibles = [...dic].filter(([n]) => n.length >= 4 && n.includes(central) && usaPanel(n));
    const faltan = posibles.filter(([n, e]) => e.z >= U && !sol.has(n) && !excl.has(n)).map(([n]) => n).sort();
    if (faltan.length)
      err(d.id, `palabras frecuentes posibles sin decidir (incluir o excluir con motivo): ${faltan.join(", ")}`);

    // Revisión manual: palabras apenas debajo del umbral (no se incorporan solas).
    const margen = cfg.constructor_margen_revision_manual;
    const cerca = posibles.filter(([n, e]) => e.z < U && e.z >= U - margen && !sol.has(n) && !excl.has(n))
      .sort((a, b) => b[1].z - a[1].z).map(([n]) => n);
    if (cerca.length)
      aviso(d.id, `${cerca.length} palabras entre ${(U - margen).toFixed(1)} y ${U} para revisión manual: ${cerca.join(", ")}`);

    // Punto 20: las excluidas a propósito se cuentan aparte.
    const fueraDeLista = posibles.filter(([n]) => !sol.has(n) && !excl.has(n)).length;
    const excluidasValidas = posibles.filter(([n]) => excl.has(n)).length;
    if (fueraDeLista)
      aviso(d.id, `${fueraDeLista} palabras existen pero no están en la lista (el juego responde "Existe, pero no está en la lista de hoy"); además hay ${excluidasValidas} excluidas a propósito`);
  }

  // ---------- Contrarreloj ----------
  function contrarreloj(d: Desafio<any>) {
    const ej = d.payload.ejercicios;
    if (ej.length < cfg.contrarreloj_minimo_ejercicios)
      aviso(d.id, `${ej.length} ejercicios: un jugador rápido podría quedarse sin ejercicios (mínimo ${cfg.contrarreloj_minimo_ejercicios})`);
    let difPrev = 0;
    ej.forEach((e: any, i: number) => {
      const tag = `${d.id}#${i + 1}`;
      if (e.dificultad < difPrev) aviso(tag, "la dificultad baja respecto del anterior");
      difPrev = e.dificultad;
      if (e.tipo === "anagrama") {
        const r = normalizar(e.respuesta);
        const letras = normalizar(e.letras);
        if (clave(letras) !== clave(r)) err(tag, "las letras no forman la respuesta");
        if (letras === r) err(tag, "el anagrama no está desordenado");
        if (!dic.has(r)) err(tag, `"${r}" no está en el diccionario`);
        const alt = (porAnagrama.get(clave(r)) ?? []).filter((x) => x !== r);
        const fuertes = alt.filter((x) => dic.get(x)!.z >= cfg.frecuencia_alternativa_anagrama);
        if (fuertes.length) err(tag, `anagrama con otra solución frecuente: ${fuertes.join(", ")}`);
        else if (alt.length) aviso(tag, `otras palabras válidas raras con las mismas letras: ${alt.join(", ")} (¿se aceptan?)`);
      } else {
        if (!e.opciones.includes(e.respuesta)) err(tag, "la respuesta no está entre las opciones");
        if (new Set(e.opciones).size !== e.opciones.length) err(tag, "opciones repetidas");
        if (e.opciones.length < 3) err(tag, "menos de 3 opciones");
      }
    });
  }

  const porDisciplina: Record<string, (d: Desafio<any>) => void> = {
    "palabra-oculta": palabraOculta, conexiones, constructor, contrarreloj,
  };
  for (const d of desafios) {
    if (!comunes(d)) continue;
    const f = porDisciplina[d.disciplina];
    if (f) f(d); else err(d.id, `disciplina desconocida: ${d.disciplina}`);
  }

  // ---------- Cobertura por fecha (de los desafíos validados) ----------
  const porFecha = new Map<string, Set<string>>();
  for (const d of contexto) if (fechaValida(d.fecha_programada) && d.estado !== "rechazado")
    (porFecha.get(d.fecha_programada) ?? porFecha.set(d.fecha_programada, new Set()).get(d.fecha_programada)!).add(d.disciplina);
  const fechasValidadas = new Set(desafios.map((d) => d.fecha_programada).filter(fechaValida));
  for (const f of fechasValidadas) {
    const s = porFecha.get(f)!;
    if (s.size !== 4) err(f, `la fecha ${f} tiene ${s.size} de 4 disciplinas`);
  }

  // ---------- Colchón de días programados (punto 6): solo aviso ----------
  const listos = new Map<string, Set<string>>();
  for (const d of contexto)
    if (d.estado === "programado" && fechaValida(d.fecha_programada) && diasEntre(op.hoy, d.fecha_programada) > 0)
      (listos.get(d.fecha_programada) ?? listos.set(d.fecha_programada, new Set()).get(d.fecha_programada)!).add(d.disciplina);
  const diasListos = [...listos.values()].filter((s) => s.size === 4).length;
  if (diasListos < cfg.dias_de_colchon_minimo)
    aviso("colchon", `hay ${diasListos} días futuros programados con las 4 disciplinas; el mínimo es ${cfg.dias_de_colchon_minimo}`);

  return H;
}

export function reporteMarkdown(desafios: Desafio<any>[], H: Hallazgo[]): string {
  const filas = desafios.map((d) => {
    const h = H.filter((x) => x.id === d.id || x.id.startsWith(d.id + "#"));
    const e = h.filter((x) => x.nivel === "ERROR").length, a = h.length - e;
    return `| ${d.id} | ${d.disciplina} | ${d.estado} | ${d.fecha_programada ?? "—"} | ${e ? "❌ " + e : "✅"} | ${a} |`;
  });
  return [
    "# Reporte del validador editorial", "",
    "| id | disciplina | estado | fecha | errores | avisos |", "|---|---|---|---|---|---|", ...filas, "",
    "## Hallazgos", "", ...(H.length ? H.map((x) => `- **${x.nivel}** \`${x.id}\`: ${x.msg}`) : ["Ninguno."]), "",
  ].join("\n");
}
