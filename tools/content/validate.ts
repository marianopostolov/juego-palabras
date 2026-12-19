// Validador editorial del contenido.
// Uso: node --experimental-strip-types tools/content/validate.ts <diccionario.tsv> <archivo-o-carpeta>... [--reporte salida.md]
// El diccionario lo genera tools/dictionary/build.py (no se versiona: ver docs/licencias).
// Errores = bloquean el paso a "en-revision" o "programado". Avisos = decide una persona.

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TRANSICIONES, type Desafio, type Estado } from "../../content/schema/types.ts";

type Hallazgo = { nivel: "ERROR" | "AVISO"; id: string; msg: string };

const args = process.argv.slice(2);
const iRep = args.indexOf("--reporte");
const reporte = iRep >= 0 ? args.splice(iRep, 2)[1] : null;
const [dicPath, ...rutas] = args;
const raiz = new URL("../../", import.meta.url).pathname;
const cfg = JSON.parse(readFileSync(join(raiz, "content/config.json"), "utf8"));

// ---------- Normalización: minúsculas, sin tildes ni diéresis, ñ se conserva ----------
export function normalizar(s: string): string {
  return s.toLowerCase().replace(/ñ/g, "\u0000").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\u0000/g, "ñ");
}

// ---------- Diccionario ----------
const dic = new Map<string, { formas: string[]; z: number }>();
for (const l of readFileSync(dicPath, "utf8").split("\n")) {
  if (!l) continue;
  const [n, f, z] = l.split("\t");
  dic.set(n, { formas: f.split("|"), z: Number(z) });
}
const bloqueadas = new Map<string, string>();
for (const l of readFileSync(join(raiz, "content/listas/bloqueadas.tsv"), "utf8").split("\n")) {
  if (!l || l.startsWith("#")) continue;
  const [p, m] = l.split("\t");
  bloqueadas.set(p, m);
}
const porAnagrama = new Map<string, string[]>();
const clave = (w: string) => [...w].sort().join("");
for (const n of dic.keys()) {
  const k = clave(n);
  (porAnagrama.get(k) ?? porAnagrama.set(k, []).get(k)!).push(n);
}

// ---------- Carga de archivos ----------
function archivos(r: string): string[] {
  if (statSync(r).isDirectory()) return readdirSync(r).flatMap((x) => archivos(join(r, x)));
  return r.endsWith(".json") ? [r] : [];
}
const desafios: Desafio<any>[] = rutas.flatMap(archivos).flatMap((f) => {
  const d = JSON.parse(readFileSync(f, "utf8"));
  return Array.isArray(d) ? d : [d];
});

const H: Hallazgo[] = [];
const err = (id: string, msg: string) => H.push({ nivel: "ERROR", id, msg });
const aviso = (id: string, msg: string) => H.push({ nivel: "AVISO", id, msg });

// ---------- Reglas comunes ----------
function comunes(d: Desafio<any>) {
  for (const k of ["id", "disciplina", "estado", "historial", "revisiones", "payload"])
    if ((d as any)[k] === undefined) err(d.id ?? "?", `falta el campo "${k}"`);
  let prev: Estado | null = null;
  for (const c of d.historial) {
    if (prev && !TRANSICIONES[prev].includes(c.a)) err(d.id, `transición no permitida: ${prev} → ${c.a}`);
    if (c.a === "aprobado" && ["claude", "validador"].includes(c.por))
      err(d.id, `"${c.por}" no puede aprobar: la aprobación es humana`);
    prev = c.a;
  }
  if (prev !== d.estado) err(d.id, `el estado (${d.estado}) no coincide con el último del historial (${prev})`);
  const aprobadoHumano = d.revisiones.some((r) => r.resultado === "aprobado");
  if (["aprobado", "programado", "usado"].includes(d.estado) && !aprobadoHumano)
    err(d.id, `está "${d.estado}" sin una revisión humana aprobada`);
  if (d.estado === "programado" && !d.fecha_programada) err(d.id, "programado sin fecha");
}

// ---------- Palabra oculta ----------
function palabraOculta(d: Desafio<any>) {
  const { objetivo, mostrar } = d.payload;
  const n = normalizar(objetivo);
  const e = dic.get(n);
  const [min, max] = cfg.palabra_oculta_largo;
  if (n !== objetivo) err(d.id, `"objetivo" debe estar normalizado ("${n}")`);
  if (n.length < min || n.length > max) err(d.id, `largo ${n.length} fuera de ${min}-${max}`);
  if (!e) return err(d.id, `"${n}" no está en el diccionario`);
  if (e.z < cfg.frecuencia_minima_competitiva) err(d.id, `"${n}" es poco frecuente (${e.z} < ${cfg.frecuencia_minima_competitiva})`);
  if (e.formas.length > 1) err(d.id, `"${n}" tiene varias formas (${e.formas.join(" / ")}): ambigua al mostrar`);
  if (bloqueadas.has(n)) err(d.id, `"${n}" está bloqueada (${bloqueadas.get(n)})`);
  if (normalizar(mostrar) !== n) err(d.id, `"mostrar" no corresponde al objetivo`);
}

// ---------- Conexiones ----------
function conexiones(d: Desafio<any>) {
  const { grupos, senuelos_declarados } = d.payload;
  if (grupos.length !== 4) err(d.id, `hay ${grupos.length} grupos, deben ser 4`);
  const todas = grupos.flatMap((g: any) => g.palabras.map(normalizar));
  if (grupos.some((g: any) => g.palabras.length !== 4)) err(d.id, "cada grupo debe tener 4 palabras");
  if (new Set(todas).size !== 16) err(d.id, "hay palabras repetidas (tras normalizar)");
  const niveles = grupos.map((g: any) => g.nivel).sort().join();
  if (niveles !== "1,2,3,4") err(d.id, "los niveles deben ser 1, 2, 3 y 4");
  for (const w of todas) if (bloqueadas.has(w)) err(d.id, `"${w}" está bloqueada`);
  if (!senuelos_declarados?.length)
    aviso(d.id, "no declara señuelos: la ambigüedad solo la puede descartar una persona");
}

// ---------- Constructor ----------
function constructor(d: Desafio<any>) {
  const { letras, central, soluciones, excluidas } = d.payload;
  const L = new Set<string>(letras);
  if (L.size !== 7) err(d.id, "deben ser 7 letras distintas");
  if (!L.has(central)) err(d.id, "la letra central no está entre las 7");
  const [min, max] = cfg.constructor_soluciones;
  const sol = new Set<string>(soluciones);
  if (sol.size !== soluciones.length) err(d.id, "soluciones repetidas");
  for (const w of sol) {
    if (w.length < 4) err(d.id, `"${w}" tiene menos de 4 letras`);
    if (!w.includes(central)) err(d.id, `"${w}" no lleva la letra central "${central}"`);
    if (![...w].every((c) => L.has(c))) err(d.id, `"${w}" usa letras fuera del panel`);
    if (!dic.has(w)) err(d.id, `"${w}" no está en el diccionario`);
    if (bloqueadas.has(w)) err(d.id, `"${w}" está bloqueada`);
  }
  if (sol.size < min || sol.size > max) err(d.id, `${sol.size} soluciones, fuera de ${min}-${max}`);
  else if (sol.size > cfg.constructor_aviso_si_mas_de)
    aviso(d.id, `${sol.size} soluciones: probablemente demasiadas para 60 s`);
  // Completitud: toda palabra frecuente posible debe estar en la lista o excluida con motivo.
  const excl = new Set(excluidas.map((x: any) => x.palabra));
  const faltan: string[] = [];
  for (const [n, e] of dic) {
    if (n.length >= 4 && n.includes(central) && [...n].every((c) => L.has(c))
      && e.z >= cfg.frecuencia_minima_constructor && !sol.has(n) && !excl.has(n)) faltan.push(n);
  }
  if (faltan.length) err(d.id, `palabras frecuentes posibles sin decidir (incluir o excluir con motivo): ${faltan.join(", ")}`);
  const validasNoListadas = [...dic.keys()].filter((n) => n.length >= 4 && n.includes(central)
    && [...n].every((c) => L.has(c)) && !sol.has(n)).length;
  aviso(d.id, `${validasNoListadas} palabras válidas del diccionario no están en la lista: definir qué responde el juego si alguien las escribe`);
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
      if (clave(normalizar(e.letras)) !== clave(r)) err(tag, "las letras no forman la respuesta");
      if (normalizar(e.letras) === r) err(tag, "el anagrama no está desordenado");
      const alt = (porAnagrama.get(clave(r)) ?? []).filter((x) => x !== r);
      const fuertes = alt.filter((x) => dic.get(x)!.z >= cfg.frecuencia_alternativa_anagrama);
      if (fuertes.length) err(tag, `anagrama con otra solución frecuente: ${fuertes.join(", ")}`);
      else if (alt.length) aviso(tag, `otras palabras válidas raras con las mismas letras: ${alt.join(", ")} (¿se aceptan?)`);
      if (!dic.has(r)) err(tag, `"${r}" no está en el diccionario`);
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
for (const d of desafios) { comunes(d); porDisciplina[d.disciplina]?.(d); }

// ---------- Cobertura por fecha y repeticiones entre días ----------
const porFecha = new Map<string, Set<string>>();
for (const d of desafios) if (d.fecha_programada)
  (porFecha.get(d.fecha_programada) ?? porFecha.set(d.fecha_programada, new Set()).get(d.fecha_programada)!).add(d.disciplina);
for (const [f, s] of porFecha) if (s.size !== 4) err(f, `la fecha ${f} tiene ${s.size} de 4 disciplinas`);

// ---------- Salida ----------
const lineas = desafios.map((d) => {
  const h = H.filter((x) => x.id === d.id || x.id.startsWith(d.id + "#"));
  const e = h.filter((x) => x.nivel === "ERROR").length, a = h.length - e;
  return `| ${d.id} | ${d.disciplina} | ${d.estado} | ${d.fecha_programada ?? "—"} | ${e ? "❌ " + e : "✅"} | ${a} |`;
});
const md = [
  "# Reporte del validador editorial", "",
  "| id | disciplina | estado | fecha | errores | avisos |", "|---|---|---|---|---|---|", ...lineas, "",
  "## Hallazgos", "", ...H.map((x) => `- **${x.nivel}** \`${x.id}\`: ${x.msg}`), "",
].join("\n");
console.log(md);
if (reporte) writeFileSync(reporte, md);
process.exitCode = H.some((x) => x.nivel === "ERROR") ? 1 : 0;
