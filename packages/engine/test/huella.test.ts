// Pruebas de la huella (E2 §1.8, §5.1): NU-15, NU-16 y NU-18, más la huella del léxico.

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calcularHuella, compararCadenas, ErrorContenido, escaparCadena, fnv1a64Texto, huellaLexico, serializar,
  canonizar, ESQUEMA_1, textoCanonico, type EntradaHuella,
} from "../src/contenido/huella/index.ts";
import type { Cabecera } from "../src/nucleo/index.ts";
import { definicion, jugar, iniciada, nucleo } from "./ayuda.ts";

const NFD_MANANA = "man\u0303ana";

const constructor = (cambios: Partial<EntradaHuella> = {}, contenido: Record<string, unknown> = {}): EntradaHuella => ({
  contexto: "diaria", disciplina: "constructor", versionReglas: 1,
  parametros: { largoMinimo: 4, duracionMs: 60000 },
  ...cambios,
  contenido: { lista: ["tomate", NFD_MANANA, "nata", "mano"], letras: ["m", "a", "ñ", "n", "o", "t", "e"], central: "a", fueraDeLista: ["meta", "anota"], ...contenido },
});

const ids = ["a1", "a2", "a3", "a4", "b1", "b2", "b3", "b4", "c1", "c2", "c3", "c4", "d1", "d2", "d3", "d4"];
const conexiones = (contenido: Record<string, unknown> = {}): EntradaHuella => ({
  contexto: "diaria", disciplina: "conexiones", versionReglas: 1, parametros: { duracionMs: 90000, erroresPermitidos: 4 },
  contenido: {
    palabras: ids.map((id) => ({ id, texto: `p-${id}` })),
    grupos: ["a", "b", "c", "d"].map((l, i) => ({ nivel: i + 1, ids: [1, 2, 3, 4].map((n) => `${l}${n}`) })),
    ordenGrilla: [...ids].reverse(),
    ...contenido,
  },
});

const contrarreloj = (ejercicios?: unknown[]): EntradaHuella => ({
  contexto: "diaria", disciplina: "contrarreloj", versionReglas: 1, parametros: { duracionMs: 60000 },
  contenido: {
    ejercicios: ejercicios ?? [
      { tipo: "sinonimo", enunciado: "rápido", opciones: ["veloz", "lento", "alto"], respuesta: "veloz", dificultad: 1 },
      { tipo: "anagrama", enunciado: "amor", opciones: [], respuesta: "roma", dificultad: 2 },
    ],
  },
});

const palabraOculta = (contenido: Record<string, unknown> = {}): EntradaHuella => ({
  contexto: "diaria", disciplina: "palabra-oculta", versionReglas: 1, parametros: { duracionMs: 90000, intentos: 6 },
  contenido: { objetivo: "camión", lexico: { id: "rla-es-4-7", huella: "0123456789abcdef" }, ...contenido },
});

const h = (e: EntradaHuella) => calcularHuella(e).valor;
const rechaza = (e: EntradaHuella, msg: string) => assert.throws(() => calcularHuella(e), ErrorContenido, msg);

test("NU-15: huella — vectores, determinismo, orden significativo y errores de contenido", () => {
  // vectores FNV-1a
  assert.equal(fnv1a64Texto(""), "cbf29ce484222325");
  assert.equal(fnv1a64Texto("a"), "af63dc4c8601ec8c");
  assert.equal(fnv1a64Texto("foobar"), "85944171f73967e8");
  // vector de referencia del Constructor (§1.8)
  const texto = textoCanonico(constructor());
  assert.equal(texto, '{"contenido":{"central":"a","fueraDeLista":["anota","meta"],"letras":["m","a","ñ","n","o","t","e"],"lista":["mano","mañana","nata","tomate"]},"contexto":"diaria","disciplina":"constructor","esquema":1,"parametros":{"duracionMs":60000,"largoMinimo":4},"versionReglas":1}');
  assert.equal(new TextEncoder().encode(texto).length, 271);
  assert.deepEqual(calcularHuella(constructor()), { algoritmo: "fnv1a-64", esquema: 1, valor: "293a79650a703ab0" });
  const practica = constructor({ contexto: "practica" });
  assert.equal(new TextEncoder().encode(textoCanonico(practica)).length, 273);
  assert.equal(h(practica), "f22bb57b2cb83da9");
  // claves en otro orden o las 5 colecciones en otro orden: misma huella
  const base = h(constructor());
  const desordenado: EntradaHuella = {
    versionReglas: 1, parametros: { duracionMs: 60000, largoMinimo: 4 }, disciplina: "constructor", contexto: "diaria",
    contenido: { fueraDeLista: ["anota", "meta"], central: "a", lista: ["nata", "mano", "tomate", NFD_MANANA], letras: ["m", "a", "ñ", "n", "o", "t", "e"] },
  };
  assert.equal(h(desordenado), base);
  const cx = h(conexiones());
  const cxDesordenada = conexiones({
    palabras: [...ids].reverse().map((id) => ({ texto: `p-${id}`, id })),
    grupos: ["d", "b", "a", "c"].map((l) => ({ ids: [4, 2, 1, 3].map((n) => `${l}${n}`), nivel: "abcd".indexOf(l) + 1 })),
  });
  assert.equal(h(cxDesordenada), cx);
  // NFC y NFD: misma huella
  assert.equal(h(constructor({}, { lista: ["tomate", "mañana", "nata", "mano"] })), base);
  assert.equal(h(palabraOculta({ objetivo: "camio\u0301n" })), h(palabraOculta()));
  // orden significativo: letras, ordenGrilla, ejercicios, opciones
  assert.notEqual(h(constructor({}, { letras: ["a", "m", "ñ", "n", "o", "t", "e"] })), base);
  assert.notEqual(h(conexiones({ ordenGrilla: ids })), cx);
  const cr = contrarreloj();
  const [e1, e2] = (cr.contenido as any).ejercicios;
  assert.notEqual(h(contrarreloj([e2, e1])), h(cr));
  assert.notEqual(h(contrarreloj([{ ...e1, opciones: ["lento", "veloz", "alto"] }, e2])), h(cr));
  // errores de contenido
  rechaza(constructor({}, { central: 1.5 }), /entero|cadena/);
  rechaza(constructor({ versionReglas: 1.5 }), /entero/);
  rechaza(constructor({}, { central: null }), /null/);
  rechaza(constructor({}, { central: true }), /boolean/);
  rechaza(constructor({}, { lista: undefined }), /falta/);
  rechaza(constructor({}, { extra: [] }), /no previsto/);
  rechaza(constructor({ parametros: { duracionMs: 60000 } }), /falta/);
  rechaza(constructor({}, { central: "\ud800" }), /surrogate/);
  rechaza(constructor({}, { lista: ["mano", "mano"] }), /duplicado/);
  rechaza(constructor({}, { lista: ["mañana", NFD_MANANA] }), /duplicado/);
  rechaza(constructor({}, { fueraDeLista: ["mano"] }), /lista y en fueraDeLista/);
  rechaza(conexiones({ palabras: [...ids, "a1"].map((id) => ({ id, texto: id })) }), /duplicado/);
  const dosGrupos = (conexiones().contenido as any).grupos.map((g: any, i: number) => (i === 1 ? { ...g, ids: ["a1", "b2", "b3", "b4"] } : g));
  rechaza(conexiones({ grupos: dosGrupos }), /más de un grupo|ningún grupo/);
  // D-8: mismo nivel y mismo primer id → el mensaje dice qué pasa (antes: "duplicado o sin desempate")
  const mismoNivel = (conexiones().contenido as any).grupos.map((g: any, i: number) => (i === 1 ? { nivel: 1, ids: ["a1", "b2", "b3", "b4"] } : g));
  rechaza(conexiones({ grupos: mismoNivel }), /el id "a1" aparece en más de un grupo/);
  const vacios = [...(conexiones().contenido as any).grupos, { nivel: 5, ids: [] }, { nivel: 5, ids: [] }];
  rechaza(conexiones({ grupos: vacios }), /grupo sin ids en el nivel 5/);
  rechaza(conexiones({ ordenGrilla: ids.slice(1) }), /ordenGrilla/);
  rechaza(conexiones({ ordenGrilla: [...ids.slice(1), "a2"] }), /ordenGrilla/);
  rechaza(palabraOculta({ lexico: { id: "x", huella: "XYZ" } }), /formato/);
});

test("NU-16: huella en reconstruir — definición o contexto cambiados dan CONTENIDO_DISTINTO", () => {
  const p = jugar(iniciada(), ["sumar"]);
  const ok = nucleo.reconstruir(definicion(), p.cabecera, p.eventos);
  assert.ok(ok.ok);
  // definición modificada en un campo que entra en la huella, con eventos válidos
  const otra = nucleo.reconstruir({ ...definicion(), contenido: { meta: 3, etiquetas: ["a", "b", "c"] } }, p.cabecera, p.eventos);
  assert.equal(otra.ok ? "OK" : otra.detalle, "CONTENIDO_DISTINTO");
  // misma definición y parámetros, contexto de la cabecera cambiado
  const ctx = nucleo.reconstruir(definicion(), { ...p.cabecera, contexto: "practica" }, p.eventos);
  assert.equal(ctx.ok ? "OK" : ctx.detalle, "CONTENIDO_DISTINTO");
  // etiquetas en otro orden: es un conjunto, la huella no cambia
  const reordenada = nucleo.reconstruir({ ...definicion(), contenido: { meta: 3, etiquetas: ["a", "b"] } }, p.cabecera, p.eventos);
  assert.ok(reordenada.ok);
  // sin cabecera no se puede reconstruir
  const sin = nucleo.reconstruir(definicion(), undefined as unknown as Cabecera, p.eventos);
  assert.equal(sin.ok ? "OK" : sin.detalle, "CABECERA_INVALIDA");
});

test("NU-18: vectores de orden y de escape", () => {
  const orden = ["ñ", "z", "é", "n", "a", "á", "～", "😀", "Z"];
  assert.deepEqual([...orden].sort(compararCadenas), ["Z", "a", "n", "z", "á", "é", "ñ", "～", "😀"]);
  assert.deepEqual([...orden].sort().slice(-2), ["😀", "～"], "el sort() por defecto ordena distinto");
  const grupos = canonizar(
    [{ nivel: 2, ids: ["c4", "c1", "c3", "c2"] }, { nivel: 1, ids: ["b2", "b1", "b4", "b3"] }, { nivel: 1, ids: ["a9", "a10", "a2", "a1"] }],
    (ESQUEMA_1.conexiones.contenido as any).campos.grupos,
  );
  assert.equal(serializar(grupos), '[{"ids":["a1","a10","a2","a9"],"nivel":1},{"ids":["b1","b2","b3","b4"],"nivel":1},{"ids":["c1","c2","c3","c4"],"nivel":2}]');
  for (const s of ['a"b', "a\\b", "línea\nnueva", "\u0001", "é", "\b\t\f\r", "\u001f", "\u2028\u2029", "😀"]) {
    assert.equal(escaparCadena(s), JSON.stringify(s), `escape de ${JSON.stringify(s)}`);
  }
  assert.equal(escaparCadena("\u0001"), '"\\u0001"');
  assert.equal(serializar(-0), "0");
});

test("huella del léxico: NFC, sin repetidos, orden por puntos de código, unidas por \\n", () => {
  // valor calculado aparte con Python sobre "a\nb\ná"
  assert.equal(huellaLexico(["b", "a", "a", "a\u0301"]), "58d67c20561941c2");
  assert.equal(huellaLexico(["á", "b", "a"]), "58d67c20561941c2");
});
