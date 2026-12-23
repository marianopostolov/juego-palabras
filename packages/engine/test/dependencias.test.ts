// NU-11 (E2 §1.2, §5.1): el motor no importa node:*, apps/ ni tools/, respeta las reglas de
// dependencia entre módulos y no usa reloj, azar, red ni entorno (R-1).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : p.endsWith(".ts") ? [p] : [];
  });
}

/** Ruta relativa a src/ con "/" en cualquier sistema. */
const rel = (p: string) => relative(SRC, p).split(sep).join("/");

/** Qué puede importar cada módulo (además de sí mismo). */
const PERMITIDOS: Record<string, string[]> = {
  "texto": [],
  "lexico": [],
  "contenido/huella": [],
  "nucleo": ["contenido/huella"],
  // E3.2 (E2 §1.2): una disciplina usa nucleo, texto y lexico; contenido/huella para su descriptor del esquema 1.
  "disciplinas/palabra-oculta": ["nucleo", "texto", "lexico", "contenido/huella"],
  // E3.3: Conexiones no usa lexico.
  "disciplinas/conexiones": ["nucleo", "texto", "contenido/huella"],
  // E3.4: Constructor no usa lexico (R-8).
  "disciplinas/constructor": ["nucleo", "texto", "contenido/huella"],
  // E3.5: Contrarreloj no usa lexico (P-11: solo la respuesta editorial).
  "disciplinas/contrarreloj": ["nucleo", "texto", "contenido/huella"],
};
const moduloDe = (r: string) => Object.keys(PERMITIDOS).find((m) => r === m || r.startsWith(m + "/"));

const sinComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

test("NU-11: el motor no importa node:*, apps/ ni tools/, y respeta las dependencias entre módulos", () => {
  const lista = archivos(SRC);
  assert.ok(lista.length > 0);
  const problemas: string[] = [];
  for (const f of lista) {
    const origen = rel(f);
    const mod = moduloDe(origen);
    if (!mod) { problemas.push(`${origen}: módulo no previsto en E3.1`); continue; }
    const codigo = sinComentarios(readFileSync(f, "utf8"));
    const imports = [...codigo.matchAll(/(?:import|export)\s[^;]*?from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']/g)]
      .map((m) => m[1] ?? m[2]);
    for (const imp of imports) {
      if (!imp.startsWith(".")) { problemas.push(`${origen}: importa "${imp}"`); continue; }
      const destinoAbs = resolve(dirname(f), imp);
      const destino = rel(destinoAbs);
      if (destino.startsWith("..")) { problemas.push(`${origen}: importa fuera del motor (${imp})`); continue; }
      const modDestino = moduloDe(destino);
      if (modDestino !== mod && !PERMITIDOS[mod].includes(modDestino ?? "")) {
        problemas.push(`${origen}: ${mod} no puede depender de ${modDestino ?? destino}`);
      }
    }
    // R-1: sin reloj, azar, red, temporizadores ni entorno
    const prohibido = /\bDate\.now\b|\bnew Date\b|\bMath\.random\b|\bperformance\.now\b|\bsetTimeout\b|\bsetInterval\b|\bfetch\s*\(|\bprocess\.|\brequire\s*\(|\bglobalThis\b|\blocalStorage\b|\blocaleCompare\b|\bIntl\./;
    codigo.split(/\r?\n/).forEach((l, i) => {
      if (prohibido.test(l)) problemas.push(`${origen}:${i + 1}: ${l.trim()}`);
    });
  }
  assert.deepEqual(problemas, []);
});
