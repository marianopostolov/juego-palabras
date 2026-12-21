// Línea de comandos del validador editorial.
// Uso: node --experimental-strip-types tools/content/validate.ts <diccionario.tsv> <archivo-o-carpeta>... [--reporte salida.md] [--hoy AAAA-MM-DD]
// Valida los desafíos de las rutas indicadas, usando TODO content/ como contexto
// (ids únicos, repetición, colchón) y content/historial/registro.json como historial.
// El diccionario lo genera tools/dictionary/build.py y no se versiona (ver docs/licencias).

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fechaValida, parsearBloqueadas, parsearDiccionario, reporteMarkdown, validar } from "./validator.ts";

const args = process.argv.slice(2);
const flag = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const reporte = flag("--reporte");
const hoy = flag("--hoy") ?? new Date().toISOString().slice(0, 10);
const [dicPath, ...rutas] = args;
const raiz = resolve(new URL("../../", import.meta.url).pathname);

if (!dicPath || !existsSync(dicPath)) {
  console.error(`No encuentro el diccionario "${dicPath ?? ""}". Generalo con tools/dictionary/build.py (ver tools/dictionary/README.md).`);
  process.exit(2);
}
if (!fechaValida(hoy)) { console.error(`--hoy inválido: ${hoy}`); process.exit(2); }

function archivos(r: string): string[] {
  if (statSync(r).isDirectory()) return readdirSync(r).sort().flatMap((x) => archivos(join(r, x)));
  return r.endsWith(".json") ? [resolve(r)] : [];
}

// Todo el contenido se carga una sola vez: los mismos objetos sirven de contexto y de objetivo.
const carpeta = new WeakMap<object, string>();
const porArchivo = new Map<string, any[]>();
const raizContenido = [join(raiz, "content/dias"), join(raiz, "content/borradores")];
for (const f of [...new Set([...raizContenido.filter(existsSync).flatMap(archivos), ...rutas.flatMap(archivos)])]) {
  const d = JSON.parse(readFileSync(f, "utf8"));
  const lista = Array.isArray(d) ? d : [d];
  const padre = basename(dirname(f));
  if (relative(join(raiz, "content/dias"), f).split("/").length === 2 && fechaValida(padre))
    for (const x of lista) carpeta.set(x, padre);
  porArchivo.set(f, lista);
}
const objetivo = new Set(rutas.flatMap(archivos));
const desafios = [...porArchivo].filter(([f]) => objetivo.has(f)).flatMap(([, l]) => l);
const contexto = [...porArchivo.values()].flat();

const cfg = JSON.parse(readFileSync(join(raiz, "content/config.json"), "utf8"));
const dic = parsearDiccionario(readFileSync(dicPath, "utf8"));
const bloqueadas = parsearBloqueadas(readFileSync(join(raiz, "content/listas/bloqueadas.tsv"), "utf8"));
const regPath = join(raiz, "content/historial/registro.json");
const registro = existsSync(regPath) ? JSON.parse(readFileSync(regPath, "utf8")) : null;

const H = validar(desafios, dic, bloqueadas, cfg, { hoy, registro, contexto, carpeta });
const md = reporteMarkdown(desafios, H);
console.log(`Hoy (UTC): ${hoy} · validados: ${desafios.length} · contexto: ${contexto.length}\n`);
console.log(md);
if (reporte) writeFileSync(reporte, md);
process.exitCode = H.some((x) => x.nivel === "ERROR") ? 1 : 0;
