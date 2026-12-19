// Línea de comandos del validador editorial.
// Uso: node --experimental-strip-types tools/content/validate.ts <diccionario.tsv> <archivo-o-carpeta>... [--reporte salida.md]
// El diccionario lo genera tools/dictionary/build.py y no se versiona (ver docs/licencias).

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parsearBloqueadas, parsearDiccionario, reporteMarkdown, validar } from "./validator.ts";

const args = process.argv.slice(2);
const iRep = args.indexOf("--reporte");
const reporte = iRep >= 0 ? args.splice(iRep, 2)[1] : null;
const [dicPath, ...rutas] = args;
const raiz = new URL("../../", import.meta.url).pathname;

if (!dicPath || !existsSync(dicPath)) {
  console.error(`No encuentro el diccionario "${dicPath ?? ""}". Generalo con tools/dictionary/build.py (ver tools/dictionary/README.md).`);
  process.exit(2);
}

function archivos(r: string): string[] {
  if (statSync(r).isDirectory()) return readdirSync(r).sort().flatMap((x) => archivos(join(r, x)));
  return r.endsWith(".json") ? [r] : [];
}

const cfg = JSON.parse(readFileSync(join(raiz, "content/config.json"), "utf8"));
const dic = parsearDiccionario(readFileSync(dicPath, "utf8"));
const bloqueadas = parsearBloqueadas(readFileSync(join(raiz, "content/listas/bloqueadas.tsv"), "utf8"));
const desafios = rutas.flatMap(archivos).flatMap((f) => {
  const d = JSON.parse(readFileSync(f, "utf8"));
  return Array.isArray(d) ? d : [d];
});

const H = validar(desafios, dic, bloqueadas, cfg);
const md = reporteMarkdown(desafios, H);
console.log(md);
if (reporte) writeFileSync(reporte, md);
process.exitCode = H.some((x) => x.nivel === "ERROR") ? 1 : 0;
