// Pruebas del validador editorial.
// Correr: npm test   (node --test con soporte de TypeScript, Node >= 22.6)
// Unitarias: diccionario, configuración y lista de bloqueo FIJAS de tools/content/fixtures/.
// Repositorio: leen archivos reales del repo. Integración: usan data/dicc.tsv si existe.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  diasEntre, fechaValida, normalizar, parsearBloqueadas, parsearDiccionario, sumarDias, validar,
  type ConfigEditorial, type Hallazgo, type Opciones, type Registro,
} from "./validator.ts";
import { RAIZ, carpetaDeDia, raizDesde } from "./rutas.ts";
import path from "node:path";

const raiz = RAIZ;
const leer = (p: string) => readFileSync(join(raiz, p), "utf8");
const FX = "tools/content/fixtures/";
const dic = parsearDiccionario(leer(FX + "diccionario-prueba.tsv"));
const bloqueadas = parsearBloqueadas(leer(FX + "bloqueadas-prueba.tsv"));
const cfg: ConfigEditorial = JSON.parse(leer(FX + "config-prueba.json"));
const HOY = "2027-01-01";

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
/** Desafío aprobado por una persona y programado para una fecha. */
function programado(disciplina: string, payload: any, fecha: string, extra: any = {}) {
  const d = desafio(disciplina, payload, { estado: "programado", fecha_programada: fecha, ...extra });
  d.historial.push({ a: "aprobado", fecha: "x", por: "mariano" }, { a: "programado", fecha: "x", por: "mariano" });
  d.revisiones = [{ por: "mariano", fecha: "x", resultado: "aprobado" }] as any;
  return d;
}
const REG_COMPLETO: Registro = { desde: "2020-01-01", entradas: [] };
const correrCon = (op: Partial<Opciones>, ...ds: any[]) =>
  validar(ds, dic, bloqueadas, cfg, { hoy: HOY, registro: REG_COMPLETO, ...op });
const correr = (...ds: any[]) => correrCon({}, ...ds);
const errores = (h: Hallazgo[]) => h.filter((x) => x.nivel === "ERROR").map((x) => x.msg);
const avisos = (h: Hallazgo[]) => h.filter((x) => x.nivel === "AVISO" && x.id !== "colchon").map((x) => x.msg);
const contiene = (lista: string[], texto: string) =>
  assert.ok(lista.some((m) => m.includes(texto)), `se esperaba un mensaje con "${texto}" en:\n${lista.join("\n")}`);
const noContiene = (lista: string[], texto: string) =>
  assert.ok(!lista.some((m) => m.includes(texto)), `no se esperaba "${texto}" en:\n${lista.join("\n")}`);

const po = (objetivo: string) => ({ objetivo, mostrar: objetivo.toUpperCase() });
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
const ejercicio = { tipo: "asociacion", pista: "X", opciones: ["A", "B", "C"], respuesta: "A", dificultad: 1 };
const crOk = () => ({ ejercicios: Array.from({ length: 20 }, () => ({ ...ejercicio })) });
/** Las 4 disciplinas programadas para una fecha. */
const diaCompleto = (fecha: string, palabra = "selva") => [
  programado("palabra-oculta", po(palabra), fecha),
  programado("conexiones", conexionesOk(), fecha),
  programado("constructor", constructorOk(), fecha),
  programado("contrarreloj", crOk(), fecha),
];

// ======================= UNITARIAS =======================

test("normalizar quita tildes y diéresis pero conserva la ñ", () => {
  assert.equal(normalizar("Camión"), "camion");
  assert.equal(normalizar("PINGÜINO"), "pinguino");
  assert.equal(normalizar("Año"), "año");
  assert.notEqual(normalizar("año"), normalizar("ano"));
});

test("un desafío correcto en revisión no tiene hallazgos (con historial completo)", () => {
  assert.deepEqual(correr(desafio("conexiones", conexionesOk())).filter((h) => h.id !== "colchon"), []);
});

// ---------- ciclo de vida ----------
test("aprobar sin revisión humana es error", () => {
  const d = desafio("conexiones", conexionesOk(), { estado: "aprobado" });
  d.historial.push({ a: "aprobado", fecha: "x", por: "mariano" });
  contiene(errores(correr(d)), "sin una revisión humana aprobada");
});

test("Claude no puede aprobar, ni en el historial ni en la revisión", () => {
  const d = desafio("conexiones", conexionesOk(), { estado: "aprobado" });
  d.historial.push({ a: "aprobado", fecha: "x", por: "claude" });
  d.revisiones = [{ por: "claude", fecha: "x", resultado: "aprobado" }] as any;
  const e = errores(correr(d));
  contiene(e, "no puede aprobar");
  contiene(e, "sin una revisión humana aprobada");
});

test("con revisión humana el aprobado es válido", () => {
  const d = desafio("conexiones", conexionesOk(), { estado: "aprobado" });
  d.historial.push({ a: "aprobado", fecha: "x", por: "mariano" });
  d.revisiones = [{ por: "mariano", fecha: "x", resultado: "aprobado" }] as any;
  assert.deepEqual(errores(correr(d)), []);
});

test("saltar de borrador a programado es una transición no permitida", () => {
  const d = desafio("conexiones", conexionesOk(), {
    estado: "programado", fecha_programada: "2027-01-04",
    historial: [{ a: "borrador", fecha: "x", por: "claude" }, { a: "programado", fecha: "x", por: "mariano" }],
  });
  contiene(errores(correr(d)), "transición no permitida: borrador → programado");
});

test("el estado debe coincidir con el último del historial", () => {
  contiene(errores(correr(desafio("conexiones", conexionesOk(), { estado: "borrador" }))),
    "no coincide con el último del historial");
});

test("falta un campo obligatorio", () => {
  const d: any = desafio("conexiones", conexionesOk());
  delete d.revisiones;
  contiene(errores(correr(d)), 'falta el campo "revisiones"');
});

// ---------- palabra oculta ----------
test("palabra oculta: forma ambigua por tilde, rara, fuera de largo, no normalizada, bloqueada o inexistente", () => {
  contiene(errores(correr(desafio("palabra-oculta", po("cortes")))), "varias formas");
  contiene(errores(correr(desafio("palabra-oculta", po("orbe")))), "poco frecuente");
  contiene(errores(correr(desafio("palabra-oculta", po("pelotazo")))), "fuera de 4-7");
  contiene(errores(correr(desafio("palabra-oculta", { objetivo: "Selva", mostrar: "SELVA" }))), "debe estar normalizado");
  contiene(errores(correr(desafio("palabra-oculta", po("polla")))), "bloqueada");
  contiene(errores(correr(desafio("palabra-oculta", po("nube")))), "no está en el diccionario");
});

// ---------- conexiones ----------
test("conexiones: repetidas tras normalizar, grupo incompleto, niveles y señuelos", () => {
  const p = conexionesOk(); p.grupos[3].palabras[3] = "Úno";
  contiene(errores(correr(desafio("conexiones", p))), "repetidas");
  const q = conexionesOk(); q.grupos[0].palabras.pop();
  contiene(errores(correr(desafio("conexiones", q))), "4 palabras");
  const r = conexionesOk(); r.grupos[0].nivel = 2 as any;
  contiene(errores(correr(desafio("conexiones", r))), "niveles");
  const s = conexionesOk(); s.senuelos_declarados = [];
  contiene(avisos(correr(desafio("conexiones", s))), "no declara señuelos");
});

// ---------- constructor ----------
test("conexiones: un señuelo que no es una palabra del tablero es error (decisión 4)", () => {
  const d = conexionesOk(); d.senuelos_declarados = [{ palabra: "MERCURIO", podria_parecer: "C", por_que_no: "no está" }];
  contiene(errores(correr(desafio("conexiones", d))), 'el señuelo "MERCURIO" no es una palabra del tablero');
  // se compara tras normalizar: "sól" es SOL
  const n = conexionesOk(); n.senuelos_declarados = [{ palabra: "sól", podria_parecer: "B", por_que_no: "x" }];
  assert.deepEqual(errores(correr(desafio("conexiones", n))), []);
});

test("conexiones: un señuelo sin justificación es error; sin señuelos sigue siendo aviso (decisión 4)", () => {
  for (const malo of [{ podria_parecer: "B", por_que_no: "" }, { podria_parecer: "  ", por_que_no: "x" }, { por_que_no: "x" }]) {
    const d: any = conexionesOk(); d.senuelos_declarados = [{ palabra: "SOL", ...malo }];
    contiene(errores(correr(desafio("conexiones", d))), 'el señuelo "SOL" no tiene justificación');
  }
  const s = conexionesOk(); s.senuelos_declarados = [];
  assert.deepEqual(errores(correr(desafio("conexiones", s))), []);
  contiene(avisos(correr(desafio("conexiones", s))), "no declara señuelos");
});

test("constructor completo: sin errores; avisos de revisión manual y de palabras fuera de lista", () => {
  const h = correr(desafio("constructor", constructorOk()));
  assert.deepEqual(errores(h), []);
  contiene(avisos(h), "1 palabras entre 3.1 y 3.6 para revisión manual: pileta");
});

test("punto 20: el aviso de fuera de lista no suma las excluidas a propósito", () => {
  // Fuera de lista: pileta (3,4) y plateo (1,0) = 2. Excluida a propósito: polla = 1.
  const a = avisos(correr(desafio("constructor", constructorOk())));
  contiene(a, '2 palabras existen pero no están en la lista (el juego responde "Existe, pero no está en la lista de hoy"); además hay 1 excluidas a propósito');
});

test("constructor: una palabra frecuente posible sin decidir es error", () => {
  const p = constructorOk();
  p.soluciones = p.soluciones.filter((w) => w !== "pelota");
  contiene(errores(correr(desafio("constructor", p))), "sin decidir (incluir o excluir con motivo): pelota");
});

test("constructor: la palabra bloqueada tiene que estar excluida explícitamente", () => {
  const p = constructorOk(); p.excluidas = [];
  contiene(errores(correr(desafio("constructor", p))), "polla");
});

test("constructor: fuera del objetivo editorial es aviso; fuera del rango admitido es error", () => {
  const conObj = (o: [number, number]) => validar([desafio("constructor", constructorOk())], dic, bloqueadas,
    { ...cfg, constructor_objetivo: o }, { hoy: HOY, registro: REG_COMPLETO });
  contiene(avisos(conObj([20, 30])), "16 soluciones, fuera del objetivo editorial 20-30");
  assert.deepEqual(errores(conObj([20, 30])), []);
  const s = constructorOk(); s.soluciones = s.soluciones.slice(0, 5);
  contiene(errores(correr(desafio("constructor", s))), "fuera del rango admitido 15-40");
});

test("constructor: sin la central, letras fuera del panel, inexistente y panel incompleto", () => {
  const p = constructorOk(); p.soluciones.push("tela");
  contiene(errores(correr(desafio("constructor", p))), 'no lleva la letra central "p"');
  const q = constructorOk(); q.soluciones.push("pintura");
  contiene(errores(correr(desafio("constructor", q))), "fuera del panel");
  const r = constructorOk(); r.soluciones.push("peloe");
  contiene(errores(correr(desafio("constructor", r))), "no está en el diccionario");
  const t = constructorOk(); t.letras = ["a", "e", "i", "o", "t", "l"];
  contiene(errores(correr(desafio("constructor", t))), "7 letras distintas");
});

// ---------- contrarreloj ----------
const ej = (e: any) => desafio("contrarreloj", { ejercicios: [e] });

test("contrarreloj: anagrama con otra solución frecuente es error", () => {
  contiene(errores(correr(ej({ tipo: "anagrama", letras: "CLAUESE", respuesta: "escuela", dificultad: 1 }))),
    "otra solución frecuente: secuela");
});

test("contrarreloj: anagrama mal armado o sin desordenar es error", () => {
  contiene(errores(correr(ej({ tipo: "anagrama", letras: "LANAVET", respuesta: "naranja", dificultad: 1 }))), "no forman la respuesta");
  contiene(errores(correr(ej({ tipo: "anagrama", letras: "NARANJA", respuesta: "naranja", dificultad: 1 }))), "no está desordenado");
});

test("contrarreloj: alternativa rara es solo aviso", () => {
  const h = correr(ej({ tipo: "anagrama", letras: "TRUPIAN", respuesta: "pintura", dificultad: 1 }));
  noContiene(errores(h), "anagrama");
  contiene(avisos(h), "tupiran");
});

test("contrarreloj: respuesta fuera de opciones, opciones repetidas, pocas opciones", () => {
  contiene(errores(correr(ej({ ...ejercicio, opciones: ["A", "B", "C"], respuesta: "D" }))), "no está entre las opciones");
  contiene(errores(correr(ej({ ...ejercicio, opciones: ["A", "A", "B"] }))), "opciones repetidas");
  contiene(errores(correr(ej({ ...ejercicio, opciones: ["A", "B"] }))), "menos de 3 opciones");
});

test("contrarreloj: pocos ejercicios y dificultad que baja son avisos", () => {
  const a = avisos(correr(desafio("contrarreloj", { ejercicios: [{ ...ejercicio, dificultad: 3 }, { ...ejercicio, dificultad: 1 }] })));
  contiene(a, "2 ejercicios");
  contiene(a, "la dificultad baja");
});

// ---------- cobertura y disciplina ----------
test("una fecha con menos de 4 disciplinas es error", () => {
  contiene(errores(correr(desafio("conexiones", conexionesOk(), { fecha_programada: "2027-01-04" }))), "tiene 1 de 4 disciplinas");
});

test("disciplina desconocida es error", () => {
  contiene(errores(correr(desafio("sopa-de-letras", {}))), "disciplina desconocida");
});

// ---------- punto 7: ids únicos ----------
test("punto 7: id duplicado entre desafíos validados es error, una sola vez", () => {
  const a = desafio("conexiones", conexionesOk(), { id: "dup-1" });
  const b = desafio("conexiones", conexionesOk(), { id: "dup-1" });
  const e = errores(correr(a, b)).filter((m) => m.includes("id duplicado"));
  assert.equal(e.length, 1);
  contiene(e, "aparece 2 veces");
});

test("punto 7: id duplicado contra el contexto (otro archivo) también es error", () => {
  const a = desafio("conexiones", conexionesOk(), { id: "dup-2" });
  const otro = desafio("conexiones", conexionesOk(), { id: "dup-2" });
  contiene(errores(correrCon({ contexto: [otro] }, a)), "id duplicado");
});

// ---------- punto 8: fechas ----------
test("punto 8: formato y fecha real", () => {
  assert.ok(fechaValida("2027-01-04"));
  assert.ok(fechaValida("2028-02-29"));
  for (const f of ["2027-02-29", "2027-13-01", "04/01/2027", "2027-1-4", "", null])
    assert.ok(!fechaValida(f), String(f));
  contiene(errores(correr(desafio("conexiones", conexionesOk(), { fecha_programada: "04/01/2027" }))), "fecha_programada inválida");
});

test("punto 8: la fecha debe coincidir con la carpeta", () => {
  const d = desafio("conexiones", conexionesOk(), { fecha_programada: "2027-01-05" });
  const carpeta = new WeakMap<object, string>([[d, "2027-01-04"]]);
  contiene(errores(correrCon({ carpeta }, d)), "no coincide con la carpeta 2027-01-04");
  const s = desafio("conexiones", conexionesOk());
  contiene(errores(correrCon({ carpeta: new WeakMap([[s, "2027-01-04"]]) }, s)), "no tiene fecha_programada");
});

test("punto 8: programado con fecha pasada es error; hoy es válido; usado futuro es error", () => {
  contiene(errores(correr(...diaCompleto("2026-12-31"))), "ya pasó: debería estar \"usado\"");
  noContiene(errores(correr(...diaCompleto(HOY))), "ya pasó");
  const u = programado("conexiones", conexionesOk(), "2027-02-01");
  u.estado = "usado"; u.historial.push({ a: "usado", fecha: "x", por: "sistema" });
  contiene(errores(correr(u)), "marcado \"usado\" con fecha futura");
});

test("punto 8: en revisión con fecha pasada es solo aviso", () => {
  const d = desafio("conexiones", conexionesOk(), { fecha_programada: "2026-12-01" });
  contiene(avisos(correr(d)), "ya pasó y el desafío nunca se programó");
  noContiene(errores(correr(d)), "ya pasó");
});

// ---------- punto 5: no repetición en 365 días ----------
test("punto 5: repetir la palabra oculta dentro de 365 días es error (registro)", () => {
  const reg: Registro = { desde: "2020-01-01", entradas: [{ fecha: "2026-09-01", disciplina: "palabra-oculta", palabra: "selva" }] };
  contiene(errores(correrCon({ registro: reg }, ...diaCompleto("2027-01-04"))), '"selva" se repite a 125 días');
});

test("punto 5: pasados 365 días no es repetición", () => {
  const reg: Registro = { desde: "2020-01-01", entradas: [{ fecha: "2025-12-01", disciplina: "palabra-oculta", palabra: "selva" }] };
  noContiene(errores(correrCon({ registro: reg }, ...diaCompleto("2027-01-04"))), "se repite");
});

test("punto 5: también choca con otra palabra programada en el contenido, antes o después", () => {
  const futuro = diaCompleto("2027-06-01");
  contiene(errores(correrCon({ contexto: futuro }, ...diaCompleto("2027-01-04"))), "se repite a 148 días");
});

test("punto 5: los rechazados no cuentan como uso", () => {
  const rech = desafio("palabra-oculta", po("selva"), { id: "rech", estado: "rechazado", fecha_programada: "2027-02-01" });
  rech.historial.push({ a: "rechazado", fecha: "x", por: "mariano" });
  noContiene(errores(correrCon({ contexto: [rech] }, ...diaCompleto("2027-01-04"))), "se repite");
});

test("punto 5: sin historial avisa que no puede verificar, no asume que no hay repetición", () => {
  const a = avisos(correrCon({ registro: null }, ...diaCompleto("2027-01-04")));
  contiene(a, "no se puede verificar la no repetición en 365 días: no hay historial");
  const b = avisos(correrCon({ registro: { desde: null, entradas: [] } }, ...diaCompleto("2027-01-04")));
  contiene(b, "no hay historial");
});

test("punto 5: historial parcial avisa cuántos días faltan", () => {
  const a = avisos(correrCon({ registro: { desde: "2026-07-01", entradas: [] } }, ...diaCompleto("2027-01-04")));
  contiene(a, "verificada solo desde 2026-07-01; faltan 178 días");
});

test("punto 5: sin fecha avisa coincidencias y que se verifica al programar", () => {
  const reg: Registro = { desde: "2020-01-01", entradas: [{ fecha: "2026-09-01", disciplina: "palabra-oculta", palabra: "selva", id: "po-0007" }] };
  const a = avisos(correrCon({ registro: reg }, desafio("palabra-oculta", po("selva"))));
  contiene(a, '"selva" ya está usada o programada el 2026-09-01 [registro (po-0007)]');
  contiene(a, "se verifica de nuevo al programarlo");
});

// ---------- punto 6: colchón ----------
const colchon = (h: Hallazgo[]) => h.filter((x) => x.id === "colchon");

test("punto 6: menos de 14 días programados es aviso, nunca error", () => {
  const h = correr(desafio("conexiones", conexionesOk()));
  assert.equal(colchon(h).length, 1);
  assert.equal(colchon(h)[0].nivel, "AVISO");
  assert.match(colchon(h)[0].msg, /hay 0 días futuros/);
  assert.deepEqual(errores(h), []);
});

test("punto 6: 14 días completos no avisan; un día incompleto o pasado no cuenta", () => {
  const palabras = ["tipo", "papel", "plata", "pelo", "pala", "palo", "pato", "pila", "polo", "tapa", "pelota", "patio", "plato", "poeta"];
  const dias = palabras.flatMap((p, i) => diaCompleto(sumarDias(HOY, i + 1), p));
  assert.deepEqual(colchon(correrCon({ contexto: dias }, desafio("conexiones", conexionesOk()))), []);
  const incompleto = dias.filter((d) => !(d.fecha_programada === sumarDias(HOY, 1) && d.disciplina === "constructor"));
  assert.match(colchon(correrCon({ contexto: incompleto }, desafio("conexiones", conexionesOk())))[0].msg, /hay 13 días/);
  const conHoy = [...dias.slice(4), ...diaCompleto(HOY, "pelea")]; // hoy no cuenta como futuro
  assert.match(colchon(correrCon({ contexto: conHoy }, desafio("conexiones", conexionesOk())))[0].msg, /hay 13 días/);
});

test("utilidades de fecha: diferencia y suma en UTC", () => {
  assert.equal(diasEntre("2026-12-31", "2027-01-04"), 4);
  assert.equal(sumarDias("2027-01-04", -365), "2026-01-04");
  assert.equal(sumarDias("2028-02-28", 1), "2028-02-29");
});

// ======================= REPOSITORIO =======================

/** Archivos que git versiona o versionaría con `git add -A` (respeta .gitignore). */
function archivosParaGit(): string[] {
  const salida = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: raiz, encoding: "utf8" });
  return salida.split("\0").filter((f) => f && existsSync(join(raiz, f)));
}

test("punto 19: no se versionan datos derivados del diccionario real (según git)", () => {
  const permitidos = new Set([
    "content/listas/bloqueadas.tsv",
    FX + "diccionario-prueba.tsv",
    FX + "bloqueadas-prueba.tsv",
  ]);
  const archivos = archivosParaGit();
  assert.ok(archivos.length > 10, "git no devolvió archivos: ¿se corre fuera del repo?");
  const datos = archivos.filter((f) => /\.(tsv|csv|dic|aff|txt|dat)$/i.test(f) && !permitidos.has(f));
  assert.deepEqual(datos, [], "hay archivos de datos no permitidos");
  for (const f of archivos) {
    const kb = statSync(join(raiz, f)).size / 1024;
    assert.ok(kb < 200, `${f} pesa ${kb.toFixed(0)} KB: ¿es un dato derivado?`);
  }
  for (const f of ["data/dicc.tsv", "data/x.tsv"])
    assert.equal(spawnSync("git", ["check-ignore", "-q", f], { cwd: raiz }).status, 0, `${f} debería estar ignorado`);
  const dicPrueba = leer(FX + "diccionario-prueba.tsv").split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
  assert.ok(dicPrueba.length < 100, "el diccionario de prueba debe ser chico e inventado");
});

test("punto 21: la configuración de prueba está separada y es completa", () => {
  const real = JSON.parse(leer("content/config.json"));
  const prueba = JSON.parse(leer(FX + "config-prueba.json"));
  const claves = (o: object) => Object.keys(o).filter((k) => !k.startsWith("_")).sort();
  assert.deepEqual(claves(prueba), claves(real), "las dos configuraciones deben tener las mismas claves");
});

test("decisiones de Mariano 2026-12-21 reflejadas en la configuración real", () => {
  const real = JSON.parse(leer("content/config.json"));
  assert.equal(real.frecuencia_minima_constructor, 3.6);
  assert.deepEqual(real.constructor_objetivo, [20, 30]);
  assert.equal(real.dias_de_colchon_minimo, 14);
  assert.equal(real.palabra_oculta_ventana_repeticion_dias, 365);
});

test("la muestra del 2027-01-04 tiene las 4 disciplinas, en revisión, sin aprobaciones y con 26 soluciones", () => {
  const dir = "content/dias/2027-01-04";
  const ds = readdirSync(join(raiz, dir)).map((f) => JSON.parse(leer(join(dir, f))));
  assert.deepEqual(ds.map((d) => d.disciplina).sort(), ["conexiones", "constructor", "contrarreloj", "palabra-oculta"]);
  for (const d of ds) {
    assert.equal(d.estado, "en-revision");
    assert.equal(d.fecha_programada, "2027-01-04");
    assert.deepEqual(d.revisiones, []);
  }
  assert.equal(ds.find((d) => d.disciplina === "constructor").payload.soluciones.length, 26);
});

// ======================= INTEGRACIÓN (diccionario real) =======================

const dicReal = join(raiz, "data/dicc.tsv");
const sinDic = !existsSync(dicReal) && "data/dicc.tsv no existe (se genera con tools/dictionary)";
const cli = (...a: string[]) => spawnSync(process.execPath,
  ["--experimental-strip-types", "--no-warnings", join(raiz, "tools/content/validate.ts"), dicReal, ...a, "--hoy", "2026-12-21"],
  { cwd: raiz, encoding: "utf8" });

test("integración: la muestra del 2027-01-04 pasa sin errores por la línea de comandos", { skip: sinDic }, () => {
  const r = cli("content/dias/2027-01-04");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!r.stdout.includes("**ERROR**"), r.stdout);
  assert.ok(r.stdout.includes("no se puede verificar la no repetición"), "debe avisar que no hay historial");
  assert.ok(r.stdout.includes("hay 0 días futuros programados"), "debe avisar el colchón");
});

test("integración: el ejemplo con errores falla por la línea de comandos", { skip: sinDic }, () => {
  const r = cli("content/borradores");
  assert.equal(r.status, 1);
  for (const t of ["no puede aprobar", "cortes / cortés", 'no lleva la letra central "p"', "secuela", "no está entre las opciones"])
    assert.ok(r.stdout.includes(t), `falta "${t}"`);
});

// ======================= COMPATIBILIDAD DE RUTAS (Windows / Linux) =======================

test("rutas: raizDesde convierte URLs de Windows sin duplicar la unidad", () => {
  assert.equal(raizDesde("file:///C:/Users/Mariano/juego-palabras/tools/content/x.ts", { windows: true }),
    "C:\\Users\\Mariano\\juego-palabras\\");
  // El error original: new URL(...).pathname da "/C:/..." y al resolverlo en Windows queda "C:\C:\...".
  const original = new URL("../../", "file:///C:/Users/Mariano/juego-palabras/tools/content/x.ts").pathname; // rutas-ok: documenta el error
  assert.equal(original, "/C:/Users/Mariano/juego-palabras/");
});

test("rutas: los espacios no quedan como %20 (Windows y Linux)", () => {
  assert.equal(raizDesde("file:///C:/Users/Mi%20Usuario/juego/tools/content/x.ts", { windows: true }), "C:\\Users\\Mi Usuario\\juego\\");
  assert.equal(raizDesde("file:///home/mi%20usuario/juego/tools/content/x.ts", { windows: false }), "/home/mi usuario/juego/");
});

test("rutas: RAIZ es absoluta, real y contiene package.json", () => {
  assert.ok(path.isAbsolute(RAIZ));
  assert.ok(!/%[0-9A-F]{2}/i.test(RAIZ), `RAIZ con caracteres codificados: ${RAIZ}`);
  assert.ok(!/^[\\/][A-Za-z]:/.test(RAIZ), `RAIZ con la unidad mal formada: ${RAIZ}`);
  assert.ok(existsSync(path.join(RAIZ, "package.json")));
});

test("rutas: carpetaDeDia funciona con separadores de Windows y de Linux", () => {
  const w = path.win32, x = path.posix;
  assert.equal(carpetaDeDia("C:\\repo", "C:\\repo\\content\\dias\\2027-01-04\\constructor.json", w), "2027-01-04");
  assert.equal(carpetaDeDia("C:\\repo", "C:\\repo\\content\\borradores\\x\\a.json", w), null);
  assert.equal(carpetaDeDia("C:\\repo", "C:\\repo\\content\\dias\\2027-01-04\\sub\\a.json", w), null);
  assert.equal(carpetaDeDia("C:\\repo", "D:\\otro\\content\\dias\\2027-01-04\\a.json", w), null);
  assert.equal(carpetaDeDia("/repo", "/repo/content/dias/2027-01-04/constructor.json", x), "2027-01-04");
  assert.equal(carpetaDeDia("/repo", "/repo/content/dias/no-es-fecha/a.json", x), null);
});

test("rutas: ningún archivo de código usa .pathname para obtener rutas del sistema", () => {
  const codigo = archivosParaGit().filter((f) => /\.(ts|js|mjs|cjs)$/.test(f));
  const prohibido = /(import\.meta\.url\)?|\))\.pathname\b/;
  const lineas = codigo.flatMap((f) => leer(f).split(/\r?\n/).map((l, i) => ({ f, i: i + 1, l })))
    // Excepciones: comentarios y líneas marcadas a propósito con "rutas-ok".
    .filter(({ l }) => prohibido.test(l) && !l.trim().startsWith("//") && !l.includes("rutas-ok"));
  assert.deepEqual(lineas.map(({ f, i }) => `${f}:${i}`), [], "usar fileURLToPath (ver tools/content/rutas.ts)");
});

test("archivos con finales de línea de Windows (CRLF) se leen igual", () => {
  const d = parsearDiccionario("selva\tselva\t4.2\r\n\r\n# comentario\r\ncortes\tcortes|cortés\t4.0\r\n");
  assert.deepEqual([...d.keys()], ["selva", "cortes"]);
  assert.deepEqual(d.get("cortes"), { formas: ["cortes", "cortés"], z: 4 });
  const b = parsearBloqueadas("# x\r\npolla\tvulgar\t\r\n");
  assert.deepEqual([...b], [["polla", "vulgar"]]);
  assert.match(leer(".gitattributes"), /eol=lf/);
});
