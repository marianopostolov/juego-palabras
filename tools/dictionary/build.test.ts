// Pruebas de tools/dictionary/build.py: NFC antes del filtro isalpha() y equivalencia
// de la normalización Python con `normalizar` (TypeScript, R-11).
// Corre build.py con Python (sin wordfreq: norm() y preparar() no lo necesitan).
// Si no hay Python 3 en la máquina, las pruebas se omiten y lo dicen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizar } from "../../packages/engine/src/texto/index.ts";

const DIR = fileURLToPath(new URL(".", import.meta.url));

function buscarPython(): string | null {
  for (const cmd of ["python3", "python", "py"]) {
    const r = spawnSync(cmd, ["-I", "-c", "import sys; print(sys.version_info[0])"], { encoding: "utf-8" });
    if (r.status === 0 && r.stdout.trim() === "3") return cmd;
  }
  return null;
}
const PYTHON = buscarPython();
const SIN_PYTHON = PYTHON ? false : "no hay Python 3 en esta máquina";

/** Llama a norm() o preparar() de build.py con cada entrada. Entra JSON en UTF-8 (bytes); sale JSON ASCII (\\uXXXX). */
function py(funcion: "norm" | "preparar", entradas: string[]): unknown[] {
  const codigo = [
    "import sys, json",
    "sys.path.insert(0, sys.argv[1])",
    "import build",
    "datos = json.loads(sys.stdin.buffer.read().decode('utf-8'))",  // bytes UTF-8: en Windows sys.stdin usa la página de códigos local
    `print(json.dumps([build.${funcion}(x) for x in datos]))`,
  ].join("\n");
  const r = spawnSync(PYTHON!, ["-I", "-B", "-c", codigo, DIR], { input: JSON.stringify(entradas), encoding: "utf-8" });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

const nfd = (s: string) => s.normalize("NFD");
const nfc = (s: string) => s.normalize("NFC");
// palabras con ñ y vocales acentuadas (y diéresis), en minúscula como las acepta el filtro
const PALABRAS = ["mañana", "año", "ñandú", "camión", "árbol", "café", "río", "menú", "pingüino", "acción", "ñoño", "dámelo"];

test("build.py: norm() da lo mismo que normalizar (TypeScript) en NFC y en NFD", { skip: SIN_PYTHON }, () => {
  const entradas = PALABRAS.flatMap((p) => [nfc(p), nfd(p), nfc(p.toUpperCase()), nfd(p.toUpperCase())]);
  entradas.push("N\u0303", "n\u0303", "MAN\u0303ANA", "Ñandú", "pingu\u0308ino");
  assert.ok(entradas.some((e) => e !== nfc(e)), "hay entradas en NFD");
  assert.deepEqual(py("norm", entradas), entradas.map(normalizar));
});

test("build.py: una palabra en NFD pasa el filtro igual que en NFC", { skip: SIN_PYTHON }, () => {
  const enNfc = py("preparar", PALABRAS.map(nfc));
  const enNfd = py("preparar", PALABRAS.map(nfd));
  PALABRAS.forEach((p, i) => {
    // aceptada, con la forma en NFC y la normalización de TypeScript
    assert.deepEqual(enNfc[i], [nfc(p), normalizar(p)], `NFC: ${p}`);
    assert.deepEqual(enNfd[i], enNfc[i], `NFD: ${p}`);
  });
  // la causa del bug: en NFD la marca combinante no es alfabética
  const r = spawnSync(PYTHON!, ["-I", "-B", "-c", "print('man\\u0303ana'.isalpha(), 'ma\\u00f1ana'.isalpha())"], { encoding: "utf-8" });
  assert.equal(r.stdout.trim(), "False True");
});

test("build.py: los descartes de siempre se mantienen", { skip: SIN_PYTHON }, () => {
  const casos = ["", "   ", "Ñandú", nfd("Ñandú"), "París", "o'clock", "abc1", "guion-medio", "øre", "wagnerés"];
  const esperado = [null, null, null, null, null, null, null, null, null, ["wagnerés", "wagneres"]];
  assert.deepEqual(py("preparar", casos), esperado);
});
