// E3.5 Contrarreloj: CR-1 a CR-27 (E2 §5.5 con las enmiendas de docs/e2-enmiendas-e3.5.md y la
// propuesta docs/revision/propuesta-e3.5.md, revisión 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularHuella, ESQUEMA_1 } from "../src/contenido/huella/index.ts";
import { crearContrarreloj } from "../src/disciplinas/contrarreloj/index.ts";
import type { Partida, Resultado } from "../src/nucleo/index.ts";
import { normalizar } from "../src/texto/index.ts";
import { azar, foto } from "./ayuda.ts";
import { hojasDe } from "./ayuda-cx.ts";
import {
  contenidoCR, defCR, ejerciciosCR, enEjercicio, EXPLICACIONES, falloPara, iniciadaCR, indiceDe, nucleoCR, nuevaCR,
  PARAMS_CR, responder, responderActual, responderTodas, RESPUESTAS, T0, TOTAL, VENCE_CR,
} from "./ayuda-cr.ts";

const { vista, sincronizar, reconstruir, aplicar, crearPartida } = nucleoCR;
const detalle = (r: ReturnType<typeof reconstruir>) => (r.ok ? "OK" : r.detalle);
const rec = (p: Partida) => reconstruir(defCR(), foto(p.cabecera), foto(p.eventos) as any);
const tab = (p: Partida, t = T0 + 1000) => vista(p, t).tablero as any;
const sig = (p: Partida) => (p.eventos.at(-1)?.en ?? T0) + 1;
const ctx = { parametros: PARAMS_CR, versionReglas: 1, contexto: "diaria", en: T0 + 1 };

/** Respuestas editoriales en su forma original y normalizada. */
const PROHIBIDAS = new Set([...RESPUESTAS, ...RESPUESTAS.map(normalizar)]);
const esProhibida = (h: unknown) => typeof h === "string" && (PROHIBIDAS.has(h) || PROHIBIDAS.has(normalizar(h)));

/** El rechazo deja la partida idéntica, sin eventos nuevos, con el mismo índice y los mismos contadores. */
function rechazoLimpio(p: Partida, indice: unknown, respuesta: unknown, codigo: string, t = sig(p)) {
  const antes = foto(p);
  const tabAntes = tab(p, t);
  const r = responder(p, indice, respuesta, t);
  const caso = `${String(indice)} / ${JSON.stringify(respuesta)}`;
  assert.deepEqual([r.tipo, r.codigo, r.puntuable], ["RECHAZADA", codigo, false], caso);
  assert.deepEqual(foto(r.partida), antes, caso);
  assert.equal(r.partida.eventos.length, p.eventos.length, caso);
  assert.equal(indiceDe(r.partida), indiceDe(p), caso);
  const tb = tab(r.partida, t);
  assert.deepEqual([tb.actual, tb.aciertos, tb.fallos], [tabAntes.actual, tabAntes.aciertos, tabAntes.fallos], caso);
  return r;
}

/**
 * CR-19: claves exactas; una respuesta editorial solo puede aparecer como texto de `actual.opciones`
 * del ejercicio en curso, sin marca; ningún otro enunciado, ni la dificultad.
 */
function sinFiltraciones(p: Partida, t: number) {
  const v = vista(p, t, "publica") as any;
  const tb = v.tablero;
  assert.deepEqual(Object.keys(tb).sort(), ["aciertos", "actual", "fallos", "total"]);
  const ejs = ejerciciosCR();
  if (tb.actual !== null) {
    assert.equal(v.ciclo, "en-curso");
    assert.deepEqual(Object.keys(tb.actual).sort(), ["enunciado", "indice", "opciones", "tipo"]);
    assert.deepEqual(tb.actual.opciones, ejs[tb.actual.indice].opciones);
  } else {
    assert.notEqual(v.ciclo === "en-curso" && !v.cierrePendiente && indiceDe(p) < TOTAL, true, "en curso sin actual");
  }
  const sinOpciones = foto(v);
  if (sinOpciones.tablero.actual) delete sinOpciones.tablero.actual.opciones;
  const hojas = hojasDe(sinOpciones);
  for (const h of hojas) assert.ok(!esProhibida(h), `filtra "${String(h)}"`);
  const otros = ejs.filter((_, j) => j !== tb.actual?.indice).map((e) => e.enunciado).filter((x) => x !== "");
  for (const h of hojas) assert.ok(!otros.includes(h as string), `muestra otro enunciado: "${String(h)}"`);
  // los únicos números del tablero: índice, aciertos, fallos y total (no hay dificultad)
  const numeros = hojasDe(tb).filter((h) => typeof h === "number");
  assert.deepEqual(numeros, [...(tb.actual ? [tb.actual.indice] : []), tb.aciertos, tb.fallos, TOTAL]);
  return v;
}

/** CR-25: nada de lo expuesto (vista pública y campos del resultado) contiene respuestas ni explicaciones. */
function nadaExpuesto(expuesto: unknown, caso: string) {
  for (const h of hojasDe(expuesto)) {
    assert.ok(!esProhibida(h), `${caso}: filtra la respuesta "${String(h)}"`);
    assert.ok(!EXPLICACIONES.includes(h as string), `${caso}: filtra una explicación`);
  }
}
const expuestoDe = (r: Resultado) => ({ tipo: r.tipo, codigo: r.codigo, puntuable: r.puntuable, motivoFin: r.motivoFin, cierre: r.cierre, vista: r.vista });

/** Crear con contenido inválido: nunca lanza, da ERROR_CONTENIDO y el motivo identifica la regla. */
function contenidoInvalido(contenido: unknown, motivo: RegExp, caso: string) {
  let r!: ReturnType<typeof crearPartida>;
  assert.doesNotThrow(() => { r = crearPartida(defCR(contenido), "diaria", PARAMS_CR, "cr-x"); }, caso);
  assert.equal(r.ok, false, caso);
  if (r.ok) return;
  assert.equal(r.codigo, "ERROR_CONTENIDO", caso);
  assert.match(r.motivo, motivo, `${caso}: motivo «${r.motivo}»`);
}
const contenidoValido = (contenido: unknown, caso: string) => {
  const r = crearPartida(defCR(contenido), "diaria", PARAMS_CR, "cr-x");
  assert.ok(r.ok, `${caso}: ${r.ok ? "" : r.motivo}`);
};
/** Contenido con el ejercicio i cambiado (o reemplazado si `cambios` no es un objeto). */
function con(i: number, cambios: unknown, quitar: string[] = []) {
  const ejs: any[] = ejerciciosCR();
  if (typeof cambios === "object" && cambios !== null && !Array.isArray(cambios)) {
    ejs[i] = { ...ejs[i], ...cambios };
    for (const k of quitar) delete ejs[i][k];
  } else ejs[i] = cambios;
  return contenidoCR(ejs);
}

/** Permutaciones distintas de las letras de w. */
function permutaciones(w: string): string[] {
  const letras = [...w];
  const salida = new Set<string>();
  const rec = (resto: string[], acc: string) => {
    if (resto.length === 0) { salida.add(acc); return; }
    const usadas = new Set<string>();
    resto.forEach((c, i) => {
      if (usadas.has(c)) return;
      usadas.add(c);
      rec([...resto.slice(0, i), ...resto.slice(i + 1)], acc + c);
    });
  };
  rec(letras, "");
  return [...salida];
}

test("CR-1: avance; FALLO (opción existente incorrecta) frente a OPCION_INVALIDA (texto ajeno), en el mismo ejercicio", () => {
  const p = enEjercicio(1); // intrusa
  assert.deepEqual([tab(p).aciertos, tab(p).fallos, indiceDe(p)], [1, 0, 1]);
  // (a) acierto: suma y avanza
  const a = responder(p, 1, "MESA", sig(p));
  assert.deepEqual([a.tipo, a.codigo, a.puntuable], ["ACEPTADA_CON_PUNTOS", "ACIERTO", true]);
  assert.deepEqual([indiceDe(a.partida), tab(a.partida).aciertos, tab(a.partida).fallos], [2, 2, 0]);
  assert.equal(a.partida.eventos.length, p.eventos.length + 1);
  // (b) opción existente pero incorrecta: FALLO, no suma, avanza y genera un evento
  const b = responder(p, 1, "GATO", sig(p));
  assert.deepEqual([b.tipo, b.codigo, b.puntuable], ["ACEPTADA_SIN_PUNTOS", "FALLO", false]);
  assert.deepEqual([indiceDe(b.partida), tab(b.partida).aciertos, tab(b.partida).fallos], [2, 1, 1]);
  assert.equal(b.partida.eventos.length, p.eventos.length + 1);
  assert.deepEqual((b.partida.eventos.at(-1)!.datos as any).accion, { indice: 1, respuesta: "GATO" });
  // (c) texto que no es ninguna opción, con acción bien formada, secuencia correcta e índice actual
  rechazoLimpio(p, 1, "NINGUNA", "OPCION_INVALIDA");
});

test("CR-2: doble respuesta al mismo índice: FUERA_DE_TURNO; misma secuencia: SECUENCIA_INVALIDA; sin cambios", () => {
  const p = enEjercicio(1);
  const r1 = responder(p, 1, "MESA", sig(p));
  assert.equal(r1.codigo, "ACIERTO");
  rechazoLimpio(r1.partida, 1, "MESA", "FUERA_DE_TURNO");
  const q = r1.partida;
  const antes = foto(q);
  const r = aplicar(q, { secuencia: p.eventos.length, indice: 2, respuesta: "RELOJ" }, sig(q));
  assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "SECUENCIA_INVALIDA"]);
  assert.deepEqual(foto(r.partida), antes);
  assert.deepEqual([indiceDe(r.partida), tab(r.partida).aciertos, tab(r.partida).fallos], [2, 2, 0]);
});

test("CR-3: anagrama con mayúsculas, tildes, espacios en los bordes o NFD: se normaliza y se acierta", () => {
  for (const w of ["NARANJA", "  naranja ", "Naránja", "nArAnJa"]) {
    assert.equal(responder(iniciadaCR(), 0, w, T0 + 1).codigo, "ACIERTO", w);
  }
  const p = enEjercicio(3); // araña
  for (const w of ["ARAÑA", "aran\u0303a", " Aráña ", "ARAN\u0303A".normalize("NFD")]) {
    assert.equal(responder(p, 3, w, sig(p)).codigo, "ACIERTO", w);
  }
});

test("CR-4: anagrama con otras letras: LETRAS_INCORRECTAS, sin cambios (P-9)", () => {
  const p = iniciadaCR();
  for (const w of ["naranjas", "naranj", "naranjo", "", "   ", "nara nja", "naranja!", "nar-anja"]) {
    rechazoLimpio(p, 0, w, "LETRAS_INCORRECTAS");
  }
});

test("CR-5: responder el último: finalizadora sin-ejercicios, puntuable solo si acertó; acción y fin consecutivos con el mismo en (P-12)", () => {
  const p = enEjercicio(TOTAL - 1);
  for (const [w, puntuable] of [["amor", true], [falloPara(TOTAL - 1), false]] as const) {
    const t = sig(p);
    const r = responder(p, TOTAL - 1, w, t);
    assert.deepEqual([r.tipo, r.codigo, r.puntuable, r.motivoFin], ["FINALIZADORA", puntuable ? "ACIERTO" : "FALLO", puntuable, "sin-ejercicios"]);
    const [acc, fin] = r.partida.eventos.slice(-2);
    assert.deepEqual([acc.tipo, fin.tipo, acc.en, fin.en, fin.secuencia - acc.secuencia], ["accion", "fin", t, t, 1]);
    assert.deepEqual((fin.datos as any).motivo, "sin-ejercicios");
    assert.deepEqual([r.partida.estado.ciclo, r.partida.estado.motivoFin], ["terminada", "sin-ejercicios"]);
  }
});

test("CR-6: una respuesta en venceEn − 1 se aplica; en venceEn da TIEMPO_AGOTADO y el cierre", () => {
  const p = enEjercicio(1);
  assert.equal(responder(p, 1, "MESA", VENCE_CR - 1).codigo, "ACIERTO");
  const r = responder(p, 1, "MESA", VENCE_CR);
  assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "TIEMPO_AGOTADO"]);
  assert.deepEqual(r.cierre, { secuencia: p.eventos.length + 1, en: VENCE_CR });
  assert.deepEqual(r.partida.eventos.at(-1), { secuencia: p.eventos.length + 1, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE_CR });
  assert.deepEqual([r.partida.estado.ciclo, r.partida.estado.motivoFin], ["terminada", "tiempo"]);
});

test("CR-7: una partida con los 4 tipos, acertando y fallando", () => {
  const ejs = ejerciciosCR();
  assert.deepEqual([...new Set(ejs.map((e) => e.tipo))].sort(), ["anagrama", "asociacion", "definicion", "intrusa"]);
  const plan = [RESPUESTAS[0], falloPara(1), RESPUESTAS[2], falloPara(3), RESPUESTAS[4], RESPUESTAS[5], falloPara(6)];
  const { partida, ultimo } = responderTodas(iniciadaCR(), plan);
  const codigos = partida.eventos.filter((e) => e.tipo === "accion").map((e) => (e.datos as any).resultado.codigo);
  assert.deepEqual(codigos, ["ACIERTO", "FALLO", "ACIERTO", "FALLO", "ACIERTO", "ACIERTO", "FALLO"]);
  assert.deepEqual([ultimo.tipo, ultimo.motivoFin, ultimo.puntuable], ["FINALIZADORA", "sin-ejercicios", false]);
  const tb = tab(partida);
  assert.deepEqual([tb.actual, tb.aciertos, tb.fallos, tb.total], [null, 4, 3, TOTAL]);
});

test("CR-8: contenido inválido o mal formado: ERROR_CONTENIDO con un motivo que identifica la regla, sin excepciones", () => {
  // Reglas de §2.2 (verificarContenido)
  contenidoInvalido(contenidoCR([]), /no hay ejercicios/, "0 ejercicios");
  contenidoInvalido(con(0, { tipo: "sopa" }), /ejercicios\[0\]\.tipo desconocido: "sopa"/, "tipo desconocido");
  contenidoInvalido(con(0, { opciones: ["naranja"] }), /ejercicios\[0\]: el anagrama no lleva opciones/, "anagrama con opciones");
  contenidoInvalido(con(0, { enunciado: "" }), /ejercicios\[0\]: el anagrama tiene enunciado o respuesta vacíos/, "anagrama vacío");
  contenidoInvalido(con(0, { enunciado: "JANARAX" }), /ejercicios\[0\]: las letras del anagrama no forman la respuesta/, "letras que no forman");
  for (const e of ["NARANJA", "Naránja", "naranja", "Nara\u0301nja"]) {
    contenidoInvalido(con(0, { enunciado: e }), /ejercicios\[0\]: el anagrama no está desordenado/, `sin desordenar ${e}`);
  }
  contenidoInvalido(con(3, { enunciado: "NARAA" }), /ejercicios\[3\]: las letras del anagrama no forman la respuesta/, "N en lugar de Ñ");
  contenidoInvalido(con(1, { respuesta: "SILLA" }), /ejercicios\[1\]\.respuesta no está entre las opciones/, "respuesta fuera de las opciones");
  contenidoInvalido(con(1, { opciones: ["PERRO", "MESA", "PERRO"] }), /ejercicios\[1\]\.opciones: hay opciones repetidas/, "opciones repetidas");
  contenidoInvalido(con(2, { opciones: ["RELOJ", "BRÚJULA", "BRU\u0301JULA"] }), /ejercicios\[2\]\.opciones: hay opciones repetidas/, "repetidas en NFC");
  contenidoInvalido(con(1, { opciones: ["MESA"] }), /ejercicios\[1\]\.opciones: hay menos de 2 opciones/, "1 opción");
  contenidoInvalido(con(1, { enunciado: "¿Cuál no pertenece?" }), /ejercicios\[1\]\.enunciado: la intrusa lleva enunciado vacío/, "intrusa con enunciado");
  contenidoInvalido(con(2, { enunciado: "" }), /ejercicios\[2\]\.enunciado está vacío/, "definición sin enunciado");
  contenidoInvalido(con(4, { enunciado: "" }), /ejercicios\[4\]\.enunciado está vacío/, "asociación sin enunciado");
  // Reglas de la huella (esquema 1): verificarContenido no las mira
  for (const d of [1.5, "1", null]) {
    contenidoInvalido(con(0, { dificultad: d }), /ejercicios\[0\]\.dificultad: se esperaba entero seguro/, `dificultad ${JSON.stringify(d)}`);
  }
  contenidoInvalido(con(1, { explicacion: "x" }), /ejercicios\[1\]: campo no previsto en el esquema: explicacion/, "campo extra en un ejercicio");
  contenidoInvalido({ ...contenidoCR(), nota: "x" }, /campo no previsto en el esquema: nota/, "campo extra en el contenido");
  // Controles válidos: idénticos salvo el campo en cuestión
  contenidoValido(contenidoCR(), "base");
  contenidoValido(con(1, { opciones: ["MESA", "GATO"] }), "2 opciones");
  contenidoValido(con(3, { enunciado: "ÑARAA" }), "ÑARAA frente a araña");
  contenidoValido(con(0, { dificultad: 0 }), "dificultad 0");
  contenidoValido(con(5, { opciones: ["PAPA", "PAPÁ"] }), "PAPA y PAPÁ son opciones distintas");

  // Contenido mal formado: verificarContenido lo rechaza antes que la huella, sin lanzar
  contenidoInvalido(null, /el contenido no es un objeto/, "contenido null");
  contenidoInvalido([], /el contenido no es un objeto/, "contenido lista");
  for (const e of [{}, "x", null, 3]) contenidoInvalido({ ejercicios: e }, /ejercicios no es una lista/, `ejercicios ${JSON.stringify(e)}`);
  contenidoInvalido({}, /ejercicios no es una lista/, "sin ejercicios");
  contenidoInvalido(con(2, null), /ejercicios\[2\] no es un objeto/, "ejercicio null");
  contenidoInvalido(con(2, "RELOJ"), /ejercicios\[2\] no es un objeto/, "ejercicio cadena");
  contenidoInvalido(con(2, []), /ejercicios\[2\] no es un objeto/, "ejercicio lista");
  for (const o of ["PERRO", {}, null]) {
    contenidoInvalido(con(1, { opciones: o }), /ejercicios\[1\]\.opciones falta o no es una lista/, `opciones ${JSON.stringify(o)}`);
  }
  contenidoInvalido(con(1, { opciones: ["PERRO", 3, "MESA"] }), /ejercicios\[1\]\.opciones\[1\] no es una cadena/, "opción número");
  contenidoInvalido(con(1, { opciones: ["PERRO", null, "MESA"] }), /ejercicios\[1\]\.opciones\[1\] no es una cadena/, "opción null");
  for (const x of [3, null, ["RELOJ"]]) {
    contenidoInvalido(con(2, { enunciado: x }), /ejercicios\[2\]\.enunciado falta o no es una cadena/, `enunciado ${JSON.stringify(x)}`);
    contenidoInvalido(con(2, { respuesta: x }), /ejercicios\[2\]\.respuesta falta o no es una cadena/, `respuesta ${JSON.stringify(x)}`);
    contenidoInvalido(con(0, { tipo: x }), /ejercicios\[0\]\.tipo falta o no es una cadena/, `tipo ${JSON.stringify(x)}`);
  }
  for (const [campo, motivo] of [
    ["tipo", /ejercicios\[4\]\.tipo falta o no es una cadena/],
    ["enunciado", /ejercicios\[4\]\.enunciado falta o no es una cadena/],
    ["opciones", /ejercicios\[4\]\.opciones falta o no es una lista/],
    ["respuesta", /ejercicios\[4\]\.respuesta falta o no es una cadena/],
    ["dificultad", /ejercicios\[4\]: falta el campo obligatorio "dificultad"/], // lo rechaza la huella
  ] as const) contenidoInvalido(con(4, {}, [campo]), motivo, `sin ${campo}`);
  // verificarContenido llamado directamente: nunca lanza y siempre da un motivo
  const { verificarContenido } = crearContrarreloj();
  for (const x of [undefined, 0, "x", true, [], [[]], { ejercicios: [undefined] }, { ejercicios: [{ tipo: "anagrama" }] },
    { ejercicios: [{ tipo: "intrusa", enunciado: "", opciones: [undefined] }] }]) {
    let m: string | null = null;
    assert.doesNotThrow(() => { m = verificarContenido(x); }, JSON.stringify(x));
    assert.equal(typeof m, "string", JSON.stringify(x));
  }
});

test("CR-9: clasificación de la fila Contrarreloj (§1.5)", () => {
  const p = enEjercicio(1);
  for (const [i, w] of [[0, "MESA"], [1, "NINGUNA"], [1, 5]] as const) assert.equal(responder(p, i, w, sig(p)).tipo, "RECHAZADA");
  assert.equal(responder(iniciadaCR(), 0, "naranjo", T0 + 1).tipo, "RECHAZADA");
  assert.deepEqual([responder(p, 1, "GATO", sig(p)).tipo, responder(p, 1, "GATO", sig(p)).puntuable], ["ACEPTADA_SIN_PUNTOS", false]);
  assert.deepEqual([responder(p, 1, "MESA", sig(p)).tipo, responder(p, 1, "MESA", sig(p)).puntuable], ["ACEPTADA_CON_PUNTOS", true]);
  const u = enEjercicio(TOTAL - 1);
  assert.deepEqual([responder(u, TOTAL - 1, "amor", sig(u)).tipo, responder(u, TOTAL - 1, "amor", sig(u)).puntuable], ["FINALIZADORA", true]);
  assert.deepEqual([responder(u, TOTAL - 1, "RAMO", sig(u)).tipo, responder(u, TOTAL - 1, "RAMO", sig(u)).puntuable], ["FINALIZADORA", false]);
});

test("CR-10: replay y coherencia específica", () => {
  const completa = responderTodas(iniciadaCR(), RESPUESTAS).partida;
  const porTiempo = sincronizar(enEjercicio(3), VENCE_CR + 1).partida;
  const enCurso = responderTodas(iniciadaCR(), [RESPUESTAS[0], falloPara(1), RESPUESTAS[2]]).partida;
  for (const p of [completa, porTiempo, enCurso]) {
    const r = rec(p);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle}: ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    assert.deepEqual(vista(r.partida, T0 + 50_000, "completa"), vista(p, T0 + 50_000, "completa"));
  }
  const d = (eventos: unknown[], cabecera: unknown = enCurso.cabecera) => detalle(reconstruir(defCR(), cabecera as any, eventos as any));
  const ev = foto(enCurso.eventos) as any[];
  // un ACIERTO registrado con una respuesta incorrecta (válida: daría FALLO)
  const falso = foto(ev); falso[1].datos.accion.respuesta = falloPara(0);
  assert.equal(falso[1].datos.resultado.codigo, "ACIERTO");
  assert.equal(d(falso), "EVENTO_NO_VALIDO");
  // un índice alterado
  const otroIndice = foto(ev); otroIndice[3].datos.accion.indice = 5;
  assert.equal(d(otroIndice), "EVENTO_NO_VALIDO");
  // la última respuesta sin su fin
  assert.equal(d(foto(completa.eventos).slice(0, -1), completa.cabecera), "CIERRE_FALTANTE");
  // duracionMs no oficial
  for (const n of [59_999, 30_000]) assert.equal(d(ev, { ...enCurso.cabecera, parametros: { duracionMs: n } }), "CONTEXTO_INCOHERENTE");
  // caché alterada
  const alterada = foto(enCurso.estado) as any; alterada.disciplina.resultados[1] = true;
  assert.equal(detalle(reconstruir(defCR(), enCurso.cabecera, enCurso.eventos, alterada)), "CACHE_DISTINTA");
});

test("CR-11: campos de la huella; un texto de ayuda (explicacion) da ERROR_CONTENIDO (K-1)", () => {
  const h = (contenido: unknown) =>
    calcularHuella({ contexto: "diaria", disciplina: "contrarreloj", versionReglas: 1, parametros: PARAMS_CR, contenido }, ESQUEMA_1.contrarreloj).valor;
  const valor = h(contenidoCR());
  assert.equal(nuevaCR().cabecera.huella.valor, valor);
  assert.notEqual(h(con(2, { respuesta: "MAPA" })), valor);
  assert.notEqual(h(con(2, { opciones: ["RELOJ", "BRÚJULA", "PLANO"] })), valor);
  assert.notEqual(h(con(2, { opciones: ["MAPA", "BRÚJULA", "RELOJ"] })), valor);           // orden de las opciones
  assert.notEqual(h(contenidoCR([...ejerciciosCR()].reverse())), valor);                    // orden de los ejercicios
  assert.notEqual(h(con(2, { enunciado: "Aparato que mide el tiempo" })), valor);
  assert.notEqual(h(con(2, { dificultad: 3 })), valor);
  assert.equal(h(con(2, { enunciado: "Instrumento que mide el tiempo".normalize("NFD") })), valor); // solo NFC
  contenidoInvalido(con(1, { explicacion: EXPLICACIONES[0] }), /campo no previsto en el esquema: explicacion/, "explicacion");
});

test("CR-12: anagrama alternativo: otra palabra con las mismas letras da FALLO (P-11)", () => {
  const p = enEjercicio(6); // RAMO → amor
  for (const w of ["roma", "mora", "ROMA"]) {
    const r = responder(p, 6, w, sig(p));
    assert.deepEqual([r.codigo, r.puntuable, r.motivoFin], ["FALLO", false, "sin-ejercicios"], w);
  }
});

test("CR-13: ñ distinta de n en el juego: arana contra araña da LETRAS_INCORRECTAS", () => {
  const p = enEjercicio(3);
  for (const w of ["arana", "ARANA", "árana"]) rechazoLimpio(p, 3, w, "LETRAS_INCORRECTAS");
  assert.equal(responder(p, 3, "araña", sig(p)).codigo, "ACIERTO");
});

test("CR-14: opciones comparadas en NFC (DCR-4)", () => {
  const p = enEjercicio(2); // RELOJ, BRÚJULA, MAPA
  for (const w of ["reloj", "Reloj", " RELOJ", "RELOJ ", "BRUJULA", "brújula"]) rechazoLimpio(p, 2, w, "OPCION_INVALIDA");
  assert.equal(responder(p, 2, "BRU\u0301JULA", sig(p)).codigo, "FALLO");   // opción existente, en NFD
  assert.equal(responder(p, 2, "RELOJ", sig(p)).codigo, "ACIERTO");
  const q = enEjercicio(5); // PAPA, PAPÁ, MAMÁ; respuesta PAPÁ
  assert.equal(responder(q, 5, "PAPA\u0301", sig(q)).codigo, "ACIERTO");     // la respuesta en NFD
  assert.equal(responder(q, 5, "PAPÁ", sig(q)).codigo, "ACIERTO");
  assert.equal(responder(q, 5, "PAPA", sig(q)).codigo, "FALLO");            // se distingue de PAPÁ
  rechazoLimpio(q, 5, "papá", "OPCION_INVALIDA");
});

test("CR-15: sin acción de pasar: reenviar las letras sin cambios da FALLO y avanza (DCR-7)", () => {
  for (const w of ["JANARAN", "janaran", " JANARAN "]) {
    const r = responder(iniciadaCR(), 0, w, T0 + 1);
    assert.deepEqual([r.tipo, r.codigo, indiceDe(r.partida)], ["ACEPTADA_SIN_PUNTOS", "FALLO", 1], w);
  }
  const r = responderActual(enEjercicio(3), "ÑARAA", T0 + 10);
  assert.deepEqual([r.codigo, indiceDe(r.partida)], ["FALLO", 4]);
  // no existe una acción de pasar
  const p = iniciadaCR();
  const antes = foto(p);
  const x = aplicar(p, { secuencia: 1, indice: 0, pasar: true }, T0 + 1);
  assert.deepEqual([x.tipo, x.codigo], ["RECHAZADA", "ACCION_INVALIDA"]);
  assert.deepEqual(foto(x.partida), antes);
});

test("CR-16: ACCION_INVALIDA sin cambios", () => {
  const p = enEjercicio(2);
  const casos: Record<string, unknown>[] = [
    {}, { indice: 2 }, { respuesta: "RELOJ" },
    { indice: 2.5, respuesta: "RELOJ" }, { indice: "2", respuesta: "RELOJ" }, { indice: -1, respuesta: "RELOJ" },
    { indice: null, respuesta: "RELOJ" }, { indice: Number.MAX_SAFE_INTEGER + 2, respuesta: "RELOJ" },
    { indice: 2, respuesta: 3 }, { indice: 2, respuesta: null }, { indice: 2, respuesta: ["RELOJ"] },
    { indice: 2, respuesta: "RELOJ", extra: 1 },
  ];
  for (const c of casos) {
    const antes = foto(p);
    const r = aplicar(p, { secuencia: p.eventos.length, ...c }, sig(p));
    assert.deepEqual([r.tipo, r.codigo, r.puntuable], ["RECHAZADA", "ACCION_INVALIDA", false], JSON.stringify(c));
    assert.deepEqual(foto(r.partida), antes, JSON.stringify(c));
    assert.deepEqual([indiceDe(r.partida), tab(r.partida).aciertos, tab(r.partida).fallos], [2, 2, 0]);
  }
  // Una acción que no es un objeto no llega a la disciplina (el núcleo da SECUENCIA_INVALIDA); la
  // disciplina, evaluada directamente, la rechaza con ACCION_INVALIDA.
  const reglas = crearContrarreloj();
  for (const a of [null, 3, "RELOJ", [2, "RELOJ"]]) {
    assert.deepEqual(reglas.evaluar(p.estado.disciplina as any, a, ctx), { rechazo: "ACCION_INVALIDA" }, JSON.stringify(a));
  }
});

test("CR-17: FUERA_DE_TURNO con un índice anterior, uno posterior y uno fuera de rango, sin cambios", () => {
  const p = enEjercicio(2);
  for (const i of [0, 1, 3, TOTAL - 1, TOTAL, 99]) rechazoLimpio(p, i, "RELOJ", "FUERA_DE_TURNO");
});

test("CR-18: un ejercicio solo: la primera respuesta termina la partida", () => {
  const def = defCR(contenidoCR([ejerciciosCR()[2]]));
  for (const [w, puntuable] of [["RELOJ", true], ["MAPA", false]] as const) {
    const p = iniciadaCR("diaria", def);
    assert.equal(tab(p).total, 1);
    const r = responder(p, 0, w, T0 + 1);
    assert.deepEqual([r.tipo, r.puntuable, r.motivoFin, r.partida.eventos.length], ["FINALIZADORA", puntuable, "sin-ejercicios", 3]);
    assert.equal(tab(r.partida).actual, null);
  }
});

test("CR-19: vista pública en cada paso: claves exactas y ninguna respuesta fuera de las opciones en curso", () => {
  let p = nuevaCR();
  sinFiltraciones(p, T0);
  p = nucleoCR.iniciar(p, T0);
  const plan = [RESPUESTAS[0], falloPara(1), RESPUESTAS[2], falloPara(3), RESPUESTAS[4], falloPara(5), RESPUESTAS[6]];
  for (const w of plan) {
    const v = sinFiltraciones(p, sig(p));
    assert.equal(v.tablero.actual.indice, indiceDe(p));
    // un rechazo en el medio no cambia nada de lo que se ve
    responder(p, indiceDe(p) + 1, w, sig(p));
    p = responderActual(p, w, sig(p)).partida;
  }
  const fin = sinFiltraciones(p, sig(p));
  assert.equal(fin.tablero.actual, null);
  // la respuesta en curso aparece solo como una opción más, sin marca: misma forma para cualquier opción
  const q = enEjercicio(4);
  const actual = tab(q).actual;
  assert.deepEqual(actual, { indice: 4, tipo: "asociacion", enunciado: "Mar, arena, sol", opciones: ["PLAYA", "NIEVE", "MONTAÑA"] });
});

test("CR-20: la vista completa incluye respuestas; la pública no", () => {
  const p = enEjercicio(2);
  const c = vista(p, T0 + 100, "completa").tablero as any;
  assert.deepEqual(c.respuestas, RESPUESTAS);
  assert.deepEqual(Object.keys(c).sort(), ["aciertos", "actual", "fallos", "respuestas", "total"]);
  const pub = vista(p, T0 + 100, "publica").tablero as any;
  assert.ok(!("respuestas" in pub));
  assert.deepEqual({ ...c, respuestas: undefined }, { ...pub, respuestas: undefined });
});

test("CR-21: práctica: mismos parámetros, misma vista y otra huella; presentada como diaria da CONTENIDO_DISTINTO", () => {
  const reglas = crearContrarreloj();
  assert.deepEqual(reglas.versiones[1].parametrosOficiales("practica"), reglas.versiones[1].parametrosOficiales("diaria"));
  assert.deepEqual(reglas.versiones[1].parametrosOficiales("diaria"), { duracionMs: 60_000 });
  const juego = [RESPUESTAS[0], falloPara(1)];
  const d = responderTodas(iniciadaCR("diaria"), juego).partida;
  const pr = responderTodas(iniciadaCR("practica"), juego).partida;
  assert.notEqual(d.cabecera.huella.valor, pr.cabecera.huella.valor);
  assert.deepEqual(d.estado, pr.estado);
  assert.deepEqual(vista(d, T0 + 100), vista(pr, T0 + 100));
  const fd = sincronizar(d, VENCE_CR).partida, fp = sincronizar(pr, VENCE_CR).partida;
  assert.deepEqual(vista(fd, VENCE_CR), vista(fp, VENCE_CR));
  sinFiltraciones(fp, VENCE_CR);
  assert.equal(detalle(reconstruir(defCR(), { ...foto(pr.cabecera), contexto: "diaria" }, foto(pr.eventos))), "CONTENIDO_DISTINTO");
});

test("CR-22: propiedades con semilla (500 partidas)", () => {
  const rnd = azar(20261223);
  const ejs = ejerciciosCR();
  const finales: Record<string, number> = {};
  for (let k = 0; k < 500; k++) {
    let p = iniciadaCR();
    let t = T0;
    const pasos = 1 + rnd.entero(22);
    for (let paso = 0; paso < pasos; paso++) {
      t += 1 + rnd.entero(rnd.real() < 0.06 ? 40_000 : 3_000);
      const i = indiceDe(p);
      const ej = ejs[Math.min(i, TOTAL - 1)];
      const x = rnd.real();
      let indice: unknown = i;
      let respuesta: unknown;
      if (x < 0.35) respuesta = ej.respuesta;
      else if (x < 0.6) respuesta = ej.tipo === "anagrama" ? rnd.elegir([ej.enunciado, "roma", "mora"]) : rnd.elegir(ej.opciones);
      else if (x < 0.75) respuesta = ej.tipo === "anagrama" ? rnd.elegir(["xyz", "", ej.respuesta + "s"]) : rnd.elegir(["NINGUNA", ej.respuesta.toLowerCase(), ` ${ej.respuesta}`]);
      else if (x < 0.85) { indice = rnd.elegir([i - 1, i + 1, 99]); respuesta = ej.respuesta; }
      else if (x < 0.92) { indice = rnd.elegir([-1, 0.5, "0"]); respuesta = ej.respuesta; }
      else respuesta = rnd.elegir([3, null, ej.respuesta.toUpperCase()]);
      const antes = foto(p);
      const tbAntes = tab(p, t);
      const r = responder(p, indice, respuesta, t);
      assert.deepEqual(r.vista, vista(r.partida, t, "publica"));                                  // V-5
      const f = foto(r.partida); vista(r.partida, t + 1); assert.deepEqual(foto(r.partida), f);    // V-1
      if (r.tipo === "RECHAZADA" && r.cierre === undefined) assert.deepEqual(foto(r.partida), antes);
      const tb = tab(r.partida, t);
      if (r.tipo === "RECHAZADA") {
        assert.equal(indiceDe(r.partida), i);
        assert.deepEqual([tb.aciertos, tb.fallos], [tbAntes.aciertos, tbAntes.fallos]);
      } else {
        assert.equal(indiceDe(r.partida), i + 1);                                                  // sube de a uno
        assert.equal(r.puntuable, r.codigo === "ACIERTO");
      }
      p = r.partida;
      assert.equal(tb.aciertos + tb.fallos, indiceDe(p));                                          // respondidos
      if (p.estado.ciclo === "en-curso") assert.ok(indiceDe(p) < TOTAL, "invariante DCR-8");
      sinFiltraciones(p, t);
      const v1 = vista(p, t + 30_000), v2 = vista(sincronizar(p, t + 30_000).partida, t + 30_000);    // V-2
      assert.deepEqual({ ...v1, cierrePendiente: false }, v2);
      if (p.estado.ciclo === "terminada") break;
    }
    const r = rec(p);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle} ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    const fin = p.estado.motivoFin ?? "en-curso";
    finales[fin] = (finales[fin] ?? 0) + 1;
  }
  for (const m of ["sin-ejercicios", "tiempo", "en-curso"]) assert.ok((finales[m] ?? 0) >= 10, `${m}: ${finales[m] ?? 0}`);
});

test("CR-23: tiempo y rechazos del núcleo, sin cambios", () => {
  const p = enEjercicio(3);
  const pendiente = vista(p, VENCE_CR + 10);
  assert.deepEqual([pendiente.cierrePendiente, pendiente.ciclo, pendiente.tiempoRestanteMs], [true, "terminada", 0]);
  const s = sincronizar(p, VENCE_CR + 10).partida;
  assert.deepEqual([s.estado.ciclo, s.estado.motivoFin, s.eventos.at(-1)!.en], ["terminada", "tiempo", VENCE_CR]);
  assert.deepEqual([tab(s, VENCE_CR + 10).aciertos, tab(s, VENCE_CR + 10).fallos], [3, 0]);
  const casos: [Partida, number, string][] = [
    [nuevaCR(), T0, "NO_INICIADA"],
    [s, VENCE_CR + 20, "PARTIDA_TERMINADA"],
    [p, p.eventos.at(-1)!.en - 1, "TIEMPO_INVALIDO"],
  ];
  for (const [q, t, codigo] of casos) {
    const antes = foto(q);
    const r = responder(q, indiceDe(q), "x", t);
    assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", codigo]);
    assert.deepEqual(foto(r.partida), antes, codigo);
  }
});

test("CR-24: exhaustiva: en cada ejercicio, solo la respuesta editorial da ACIERTO", () => {
  const ejs = ejerciciosCR();
  for (let i = 0; i < TOTAL; i++) {
    const p = enEjercicio(i);
    const ej = ejs[i];
    const candidatos = ej.tipo === "anagrama" ? permutaciones(normalizar(ej.enunciado)) : ej.opciones;
    assert.ok(candidatos.length > 1);
    for (const w of candidatos) {
      const r = responder(p, i, w, sig(p));
      const esperado = ej.tipo === "anagrama" ? (w === normalizar(ej.respuesta) ? "ACIERTO" : "FALLO") : (w === ej.respuesta ? "ACIERTO" : "FALLO");
      assert.equal(r.codigo, esperado, `${i}: ${w}`);
    }
  }
});

test("CR-25: lo expuesto al jugador no filtra nada al terminar; lo interno conserva lo necesario para el replay", () => {
  // (1) cierre por sin-ejercicios
  const plan = [RESPUESTAS[0], falloPara(1), RESPUESTAS[2], RESPUESTAS[3], falloPara(4), RESPUESTAS[5], RESPUESTAS[6]];
  const { partida: completa, ultimo } = responderTodas(iniciadaCR(), plan);
  assert.equal(ultimo.motivoFin, "sin-ejercicios");
  nadaExpuesto(expuestoDe(ultimo), "sin-ejercicios (resultado)");
  nadaExpuesto(vista(completa, sig(completa), "publica"), "sin-ejercicios (vista)");
  // (2) cierre por tiempo: al aplicar en venceEn y después de sincronizar
  const p = enEjercicio(2);
  const agotado = responder(p, 2, "RELOJ", VENCE_CR);
  assert.equal(agotado.codigo, "TIEMPO_AGOTADO");
  nadaExpuesto(expuestoDe(agotado), "tiempo (resultado)");
  const porTiempo = sincronizar(p, VENCE_CR).partida;
  nadaExpuesto(vista(porTiempo, VENCE_CR + 1, "publica"), "tiempo (vista)");
  // (3) vencida sin sincronizar
  const pendiente = vista(p, VENCE_CR + 5, "publica");
  assert.equal(pendiente.cierrePendiente, true);
  nadaExpuesto(pendiente, "cierre pendiente");
  // (4) rechazo posterior al cierre
  for (const fin of [completa, porTiempo]) {
    const r = responder(fin, 0, RESPUESTAS[0], VENCE_CR + 100);
    assert.equal(r.codigo, "PARTIDA_TERMINADA");
    nadaExpuesto(expuestoDe(r), `PARTIDA_TERMINADA (${fin.estado.motivoFin})`);
  }
  for (const v of [vista(completa, VENCE_CR), vista(porTiempo, VENCE_CR + 1), pendiente, ultimo.vista, agotado.vista]) {
    assert.equal((v.tablero as any).actual, null);
  }
  // lo interno sí guarda las respuestas, y reconstruir funciona con él
  for (const q of [completa, porTiempo]) {
    assert.deepEqual((q.estado.disciplina as any).ejercicios.map((e: any) => e.respuesta), RESPUESTAS);
    const r = rec(q);
    assert.ok(r.ok, r.ok ? "" : r.motivo);
    assert.deepEqual(r.partida.estado, q.estado);
  }
  const acciones = completa.eventos.filter((e) => e.tipo === "accion").map((e) => (e.datos as any).accion.respuesta);
  assert.deepEqual(acciones, plan);
});

test("CR-26: guarda defensiva e invariante (DCR-8): en curso sin ejercicio actual da FUERA_DE_TURNO; reconstruir da CACHE_DISTINTA", () => {
  const p = enEjercicio(2);
  const alterada = foto(p) as any;
  alterada.estado.disciplina.actual = TOTAL; // solo la caché: ciclo, cabecera, eventos y tiempo como estaban
  assert.equal(alterada.estado.ciclo, "en-curso");
  assert.deepEqual([alterada.cabecera, alterada.eventos], [foto(p.cabecera), foto(p.eventos)]);
  for (const [indice, respuesta] of [[TOTAL, "amor"], [TOTAL - 1, "amor"]] as const) {
    const antes = foto(alterada);
    const r = aplicar(alterada, { secuencia: alterada.eventos.length, indice, respuesta }, sig(p));
    assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "FUERA_DE_TURNO"], String(indice));
    assert.deepEqual(foto(r.partida), antes);
    assert.equal(r.partida.eventos.length, p.eventos.length);
  }
  assert.equal(detalle(reconstruir(defCR(), p.cabecera, p.eventos, alterada.estado)), "CACHE_DISTINTA");
});

test("CR-27: el ejercicio actual según el estado (DCR-9)", () => {
  // (1) no iniciada: no se puede consultar el primer ejercicio antes de iniciar el reloj
  const nueva = nuevaCR();
  for (const vis of ["publica", "completa"] as const) {
    const v = vista(nueva, T0, vis);
    assert.equal((v.tablero as any).actual, null, vis);
  }
  const pub = vista(nueva, T0, "publica");
  const ejs = ejerciciosCR();
  const textos = new Set([...ejs.map((e) => e.enunciado).filter((x) => x !== ""), ...ejs.flatMap((e) => e.opciones)]);
  for (const h of hojasDe(pub)) {
    assert.ok(!esProhibida(h) && !textos.has(h as string), `antes de iniciar muestra "${String(h)}"`);
  }
  const antes = foto(nueva);
  const r0 = responder(nueva, 0, "naranja", T0);
  assert.deepEqual([r0.tipo, r0.codigo], ["RECHAZADA", "NO_INICIADA"]);
  assert.deepEqual(foto(r0.partida), antes);
  // (2) en curso: empieza en 0, sube en uno con cada respuesta válida que no es la última,
  // la última termina y pasa a null; los rechazos no cambian el índice
  let p = nucleoCR.iniciar(nueva, T0);
  assert.equal(tab(p).actual.indice, 0);
  for (let i = 0; i < TOTAL; i++) {
    for (const [indice, respuesta] of [[i, 7], [i + 1, RESPUESTAS[i]], [i, i === 0 || i === 3 || i === 6 ? "zzz" : "NINGUNA"]] as const) {
      const vAntes = vista(p, sig(p));
      const r = responder(p, indice, respuesta, sig(p));
      assert.equal(r.tipo, "RECHAZADA");
      assert.deepEqual(vista(r.partida, sig(p)), vAntes);
      assert.equal(tab(r.partida).actual.indice, i);
    }
    const w = i % 2 === 0 ? RESPUESTAS[i] : falloPara(i);
    const r = responder(p, i, w, sig(p));
    p = r.partida;
    if (i < TOTAL - 1) {
      assert.equal(r.tipo === "ACEPTADA_CON_PUNTOS" || r.tipo === "ACEPTADA_SIN_PUNTOS", true);
      assert.equal(tab(p).actual.indice, i + 1);
    } else {
      assert.deepEqual([r.tipo, r.motivoFin, tab(p).actual], ["FINALIZADORA", "sin-ejercicios", null]);
    }
  }
  // (3) terminada por sin-ejercicios (arriba) y por tiempo sincronizado
  const porTiempo = sincronizar(enEjercicio(2), VENCE_CR).partida;
  assert.equal(tab(porTiempo, VENCE_CR).actual, null);
  // (4) vencida sin sincronizar: la vista proyecta el cierre sin modificar la partida
  const enCurso = enEjercicio(2);
  const foto0 = foto(enCurso);
  const v = vista(enCurso, VENCE_CR + 1);
  assert.deepEqual([v.cierrePendiente, v.ciclo, (v.tablero as any).actual], [true, "terminada", null]);
  assert.deepEqual(foto(enCurso), foto0);
  assert.equal(enCurso.estado.ciclo, "en-curso");
  assert.equal(tab(enCurso, VENCE_CR - 1).actual.indice, 2);
  // proyectar decide por el ciclo, no por el índice
  const reglas = crearContrarreloj();
  const inicial = reglas.estadoInicial(contenidoCR(), PARAMS_CR, 1);
  assert.equal(inicial.actual, 0);
  for (const ciclo of ["no-iniciada", "terminada"] as const) {
    for (const vis of ["publica", "completa"] as const) assert.equal((reglas.proyectar(inicial, vis, ciclo) as any).actual, null, `${ciclo} ${vis}`);
  }
  assert.equal((reglas.proyectar(inicial, "publica", "en-curso") as any).actual.indice, 0);
});
