// Pruebas del validador editorial.
// Correr: npm test   (node --test con soporte de TypeScript, Node >= 22.6)
// Usan un diccionario inventado (fixtures/diccionario-prueba.tsv), no el real.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  normalizar, parsearBloqueadas, parsearDiccionario, validar,
  type ConfigEditorial, type Hallazgo,
} from "./validator.ts";

const raiz = new URL("../../", import.meta.url).pathname;
const leer = (p: string) => readFileSync(join(raiz, p), "utf8");
const dic = parsearDiccionario(leer("tools/content/fixtures/diccionario-prueba.tsv"));
const bloqueadas = parsearBloqueadas(leer("content/listas/bloqueadas.tsv"));
const cfg: ConfigEditorial = { ...JSON.parse(leer("content/config.json")), constructor_soluciones: [15, 40] };

// ---------- ayudantes ----------
let n = 0;
function desafio(disciplina: string, payload: any, extra: any = {}) {
  return {
    id: `t-${++n}`, disciplina, idioma: "es", contexto: "diaria",
    estado: "en-revision", fecha_programada: null,
    autoria: { generado_por: "claude", fecha: "2026-12-19T00:00:00Z" },
    historial: [
      { a: "borrador", fecha: "2026-12-19T00:00:00Z", por: "claude" },
      { a: "en-revision", fecha: "2026-12-19T00:01:00Z", por: "validador" },
    ],
    revisiones: [],
    payload,
    ...extra,
  };
}
const correr = (...ds: any[]) => validar(ds, dic, bloqueadas, cfg);
const errores = (h: Hallazgo[]) => h.filter((x) => x.nivel === "ERROR").map((x) => x.msg);
const avisos = (h: Hallazgo[]) => h.filter((x) => x.nivel === "AVISO").map((x) => x.msg);
const contiene = (lista: string[], texto: string) =>
  assert.ok(lista.some((m) => m.includes(texto)), `se esperaba un mensaje con "${texto}" en:\n${lista.join("\n")}`);

const SOLUCIONES = ["tipo", "papel", "plata", "pelo", "pala", "palo", "pato", "pila", "polo", "tapa",
  "pelota", "piloto", "patio", "plato", "poeta", "pelea"];
const constructorOk = () => ({
  letras: ["a", "e", "i", "o", "t", "l", "p"], central: "p",
  soluciones: [...SOLUCIONES], excluidas: [{ palabra: "polla", motivo: "vulgar" }],
});
const conexionesOk = () => ({
  grupos: [
    { categoria: "A", palabras: ["UNO", "DOS", "TRES", "CUATRO"], nivel: 1 },
    { categoria: "B", palabras: ["ROJO", "AZUL", "VERDE", "GRIS"], nivel: 2 },
    { categoria: "C", palabras: ["SOL", "LUNA", "MARTE", "VENUS"], nivel: 3 },
    { categoria: "D", palabras: ["PERRO", "GATO", "LORO", "PEZ"], nivel: 4 },
  ],
  senuelos_declarados: [{ palabra: "SOL", podria_parecer: "B", por_que_no: "x" }],
});

// ---------- normalización ----------
test("normalizar quita tildes y diéresis pero conserva la ñ", () => {
  assert.equal(normalizar("Camión"), "camion");
  assert.equal(normalizar("PINGÜINO"), "pinguino");
  assert.equal(normalizar("Año"), "año");
  assert.notEqual(normalizar("año"), normalizar("ano"));
});

// ---------- ciclo de vida ----------
test("un desafío correcto en revisión no tiene hallazgos", () => {
  assert.deepEqual(correr(desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" })), []);
});

test("aprobar sin revisión humana es error", () => {
  const d = desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" }, { estado: "aprobado" });
  d.historial.push({ a: "aprobado", fecha: "2026-12-19T00:02:00Z", por: "mariano" });
  contiene(errores(correr(d)), "sin una revisión humana aprobada");
});

test("Claude no puede aprobar, ni en el historial ni en la revisión", () => {
  const d = desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" }, { estado: "aprobado" });
  d.historial.push({ a: "aprobado", fecha: "2026-12-19T00:02:00Z", por: "claude" });
  d.revisiones = [{ por: "claude", fecha: "2026-12-19T00:02:00Z", resultado: "aprobado" }] as any;
  const e = errores(correr(d));
  contiene(e, "no puede aprobar");
  contiene(e, "sin una revisión humana aprobada");
});

test("con revisión humana el aprobado es válido", () => {
  const d = desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" }, { estado: "aprobado" });
  d.historial.push({ a: "aprobado", fecha: "2026-12-19T00:02:00Z", por: "mariano" });
  d.revisiones = [{ por: "mariano", fecha: "2026-12-19T00:02:00Z", resultado: "aprobado" }] as any;
  assert.deepEqual(errores(correr(d)), []);
});

test("saltar de borrador a programado es una transición no permitida", () => {
  const d = desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" }, {
    estado: "programado", fecha_programada: "2027-01-04",
    historial: [
      { a: "borrador", fecha: "x", por: "claude" },
      { a: "programado", fecha: "x", por: "mariano" },
    ],
  });
  contiene(errores(correr(d)), "transición no permitida: borrador → programado");
});

test("el estado debe coincidir con el último del historial", () => {
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" }, { estado: "borrador" }))),
    "no coincide con el último del historial");
});

test("falta un campo obligatorio", () => {
  const d: any = desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" });
  delete d.revisiones;
  contiene(errores(correr(d)), 'falta el campo "revisiones"');
});

// ---------- palabra oculta ----------
test("palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada o bloqueada", () => {
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "cortes", mostrar: "CORTES" }))), "varias formas");
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "orbe", mostrar: "ORBE" }))), "poco frecuente");
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "pelotazo", mostrar: "PELOTAZO" }))), "fuera de 4-7");
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "Selva", mostrar: "SELVA" }))), "debe estar normalizado");
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "polla", mostrar: "POLLA" }))), "bloqueada");
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "nube", mostrar: "NUBE" }))), "no está en el diccionario");
});

// ---------- conexiones ----------
test("conexiones correcta no tiene hallazgos", () => {
  assert.deepEqual(correr(desafio("conexiones", conexionesOk())), []);
});

test("conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos", () => {
  const p = conexionesOk();
  p.grupos[3].palabras[3] = "Úno";
  contiene(errores(correr(desafio("conexiones", p))), "repetidas");
  const q = conexionesOk();
  q.grupos[0].palabras.pop();
  contiene(errores(correr(desafio("conexiones", q))), "4 palabras");
  const r = conexionesOk();
  r.grupos[0].nivel = 2 as any;
  contiene(errores(correr(desafio("conexiones", r))), "niveles");
  const s = conexionesOk();
  s.senuelos_declarados = [];
  contiene(avisos(correr(desafio("conexiones", s))), "no declara señuelos");
});

// ---------- constructor ----------
test("constructor completo: sin errores, avisa las válidas fuera de lista", () => {
  const h = correr(desafio("constructor", constructorOk()));
  assert.deepEqual(errores(h), []);
  contiene(avisos(h), "2 palabras válidas del diccionario no están en la lista"); // plateo (rara) y polla (excluida)
});

test("constructor: una palabra frecuente posible sin decidir es error", () => {
  const p = constructorOk();
  p.soluciones = p.soluciones.filter((w) => w !== "pelota");
  p.excluidas.push({ palabra: "plata", motivo: "otro" }); // sigue en soluciones: no molesta
  contiene(errores(correr(desafio("constructor", p))), "sin decidir (incluir o excluir con motivo): pelota");
});

test("constructor: la palabra bloqueada tiene que estar excluida explícitamente", () => {
  const p = constructorOk();
  p.excluidas = [];
  contiene(errores(correr(desafio("constructor", p))), "polla");
});

test("constructor: sin la central, letras fuera del panel, inexistente, cantidad y panel", () => {
  const p = constructorOk();
  p.soluciones.push("tela");
  contiene(errores(correr(desafio("constructor", p))), 'no lleva la letra central "p"');
  const q = constructorOk();
  q.soluciones.push("pintura");
  contiene(errores(correr(desafio("constructor", q))), "fuera del panel");
  const r = constructorOk();
  r.soluciones.push("peloe"); // no existe
  contiene(errores(correr(desafio("constructor", r))), "no está en el diccionario");
  const s = constructorOk();
  s.soluciones = s.soluciones.slice(0, 5);
  contiene(errores(correr(desafio("constructor", s))), "fuera de 15-40");
  const t = constructorOk();
  t.letras = ["a", "e", "i", "o", "t", "l"];
  contiene(errores(correr(desafio("constructor", t))), "7 letras distintas");
});

// ---------- contrarreloj ----------
const ej = (e: any) => desafio("contrarreloj", { ejercicios: [e] });

test("contrarreloj: anagrama con otra solución frecuente es error", () => {
  contiene(errores(correr(ej({ tipo: "anagrama", letras: "CLAUESE", respuesta: "escuela", dificultad: 1 }))),
    "otra solución frecuente: secuela");
});

test("contrarreloj: anagrama mal armado o sin desordenar es error", () => {
  contiene(errores(correr(ej({ tipo: "anagrama", letras: "LANAVET", respuesta: "naranja", dificultad: 1 }))),
    "no forman la respuesta");
  contiene(errores(correr(ej({ tipo: "anagrama", letras: "NARANJA", respuesta: "naranja", dificultad: 1 }))),
    "no está desordenado");
});

test("contrarreloj: alternativa rara es solo aviso", () => {
  const h = correr(ej({ tipo: "anagrama", letras: "TRUPIAN", respuesta: "pintura", dificultad: 1 }));
  assert.ok(!errores(h).some((m) => m.includes("anagrama")));
  contiene(avisos(h), "tupiran");
});

test("contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones", () => {
  contiene(errores(correr(ej({ tipo: "asociacion", pista: "FARO", opciones: ["A", "B", "C"], respuesta: "D", dificultad: 1 }))),
    "no está entre las opciones");
  contiene(errores(correr(ej({ tipo: "intrusa", opciones: ["A", "A", "B"], respuesta: "B", explicacion: "", dificultad: 1 }))),
    "opciones repetidas");
  contiene(errores(correr(ej({ tipo: "definicion", definicion: "x", opciones: ["A", "B"], respuesta: "A", dificultad: 1 }))),
    "menos de 3 opciones");
});

test("contrarreloj: pocos ejercicios y dificultad que baja son avisos", () => {
  const d = desafio("contrarreloj", { ejercicios: [
    { tipo: "asociacion", pista: "X", opciones: ["A", "B", "C"], respuesta: "A", dificultad: 3 },
    { tipo: "asociacion", pista: "Y", opciones: ["A", "B", "C"], respuesta: "A", dificultad: 1 },
  ] });
  const a = avisos(correr(d));
  contiene(a, "2 ejercicios");
  contiene(a, "la dificultad baja");
});

// ---------- cobertura ----------
test("una fecha programada con menos de 4 disciplinas es error", () => {
  const d = desafio("palabra-oculta", { objetivo: "selva", mostrar: "SELVA" }, { fecha_programada: "2027-01-04" });
  contiene(errores(correr(d)), "tiene 1 de 4 disciplinas");
});

test("disciplina desconocida es error", () => {
  contiene(errores(correr(desafio("sopa-de-letras", {}))), "disciplina desconocida");
});

// ---------- repositorio ----------
function archivosRepo(dir = raiz): string[] {
  return readdirSync(dir).flatMap((x) => {
    if ([".git", "node_modules", "data"].includes(x)) return [];
    const p = join(dir, x);
    return statSync(p).isDirectory() ? archivosRepo(p) : [p.slice(raiz.length)];
  });
}

test("no se versionan datos derivados del diccionario real", () => {
  const permitidos = ["content/listas/bloqueadas.tsv", "tools/content/fixtures/diccionario-prueba.tsv"];
  const tsv = archivosRepo().filter((f) => /\.(tsv|dic|aff|txt)$/.test(f) && !permitidos.includes(f));
  assert.deepEqual(tsv, [], "hay archivos de datos no permitidos en el repo");
  for (const f of archivosRepo()) {
    const kb = statSync(join(raiz, f)).size / 1024;
    assert.ok(kb < 200, `${f} pesa ${kb.toFixed(0)} KB: ¿es un dato derivado?`);
  }
  assert.match(leer(".gitignore"), /^data\/$/m);
});

test("la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión y sin aprobaciones falsas", () => {
  const dir = "content/dias/2027-01-04";
  const ds = readdirSync(join(raiz, dir)).map((f) => JSON.parse(leer(join(dir, f))));
  assert.deepEqual(ds.map((d) => d.disciplina).sort(), ["conexiones", "constructor", "contrarreloj", "palabra-oculta"]);
  for (const d of ds) {
    assert.equal(d.estado, "en-revision");
    assert.equal(d.fecha_programada, "2027-01-04");
  }
});

// ---------- integración con el diccionario real (solo si existe localmente) ----------
const dicReal = join(raiz, "data/dicc.tsv");
test("integración: la muestra del 2027-01-04 pasa sin errores con el diccionario real", { skip: !existsSync(dicReal) && "data/dicc.tsv no existe (se genera con tools/dictionary)" }, () => {
  const realCfg = JSON.parse(leer("content/config.json"));
  const dir = "content/dias/2027-01-04";
  const ds = readdirSync(join(raiz, dir)).map((f) => JSON.parse(leer(join(dir, f))));
  const h = validar(ds, parsearDiccionario(readFileSync(dicReal, "utf8")), bloqueadas, realCfg);
  assert.deepEqual(errores(h), []);
});

test("integración: el ejemplo con errores falla con el diccionario real", { skip: !existsSync(dicReal) && "data/dicc.tsv no existe" }, () => {
  const realCfg = JSON.parse(leer("content/config.json"));
  const ds = JSON.parse(leer("content/borradores/ejemplo-con-errores/errores.json"));
  const e = errores(validar(ds, parsearDiccionario(readFileSync(dicReal, "utf8")), bloqueadas, realCfg));
  for (const t of ["no puede aprobar", "cortes / cortés", 'no lleva la letra central "p"', "secuela", "no está entre las opciones"])
    contiene(e, t);
});
