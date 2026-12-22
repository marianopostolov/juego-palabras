// E3.4 Constructor: CO-1 a CO-24 (E2 §5.4 con las enmiendas de docs/e2-enmiendas-e3.4.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularHuella, ESQUEMA_1 } from "../src/contenido/huella/index.ts";
import { crearConstructor } from "../src/disciplinas/constructor/index.ts";
import type { Partida } from "../src/nucleo/index.ts";
import { azar, foto } from "./ayuda.ts";
import { hojasDe } from "./ayuda-cx.ts";
import {
  BLOQUEADA, contenidoCO, defCO, ENCLITICOS, enviar, enviarTodas, FUERA, iniciadaCO, INEXISTENTES, LETRAS, LISTA,
  nucleoCO, nuevaCO, PARAMS_CO, T0, VENCE_CO,
} from "./ayuda-co.ts";

const { vista, sincronizar, reconstruir, aplicar } = nucleoCO;
const detalle = (r: ReturnType<typeof reconstruir>) => (r.ok ? "OK" : r.detalle);
const rec = (p: Partida) => reconstruir(defCO(), foto(p.cabecera), foto(p.eventos) as any);
const tab = (p: Partida, t = T0 + 1000) => vista(p, t).tablero as any;

/** El rechazo deja la partida idéntica y sin eventos nuevos. */
function rechazoLimpio(p: Partida, palabra: unknown, codigo: string, t = T0 + 500) {
  const antes = foto(p);
  const r = enviar(p, palabra, t);
  assert.deepEqual([r.tipo, r.codigo, r.puntuable], ["RECHAZADA", codigo, false], String(palabra));
  assert.deepEqual(foto(r.partida), antes, String(palabra));
  return r;
}

/** La vista pública tiene solo estas claves y ninguna palabra pendiente ni de fueraDeLista (O-3). */
function sinFiltraciones(p: Partida, t: number) {
  const v = vista(p, t, "publica") as any;
  assert.deepEqual(Object.keys(v.tablero).sort(), ["central", "encontradas", "letras", "progreso"]);
  assert.deepEqual(Object.keys(v.tablero.progreso).sort(), ["encontradas", "total"]);
  const encontradas = new Set(v.tablero.encontradas);
  const prohibidas = new Set([...LISTA.filter((w) => !encontradas.has(w)), ...FUERA]);
  for (const h of hojasDe(v)) assert.ok(!prohibidas.has(h as string), `filtra "${String(h)}"`);
  // los únicos números del tablero son los del progreso: no hay tamaño de fueraDeLista ni de pendientes
  const numeros = hojasDe(v.tablero).filter((h) => typeof h === "number");
  assert.deepEqual(numeros, [v.tablero.progreso.encontradas, LISTA.length]);
  return v;
}

test("CO-1: cada código, en el orden de verificación (O-4)", () => {
  const p = enviarTodas(iniciadaCO(), ["mano"]).partida;
  const casos: [unknown, string][] = [
    [3, "ACCION_INVALIDA"],
    ["pp", "MUY_CORTA"],        // corta, sin central y con letra fuera: gana MUY_CORTA
    ["tom", "MUY_CORTA"],       // corta y sin central
    ["pomo", "FALTA_CENTRAL"],  // sin central y con letra fuera: gana FALTA_CENTRAL
    ["tomo", "FALTA_CENTRAL"],
    ["pata", "LETRA_FUERA"],
    ["mano", "YA_ENCONTRADA"],
    ["anota", "FUERA_DE_LISTA"],
    ["tanteo", "NO_EXISTE"],
  ];
  for (const [w, codigo] of casos) rechazoLimpio(p, w, codigo);
  const r = enviar(p, "nata", T0 + 500);
  assert.deepEqual([r.tipo, r.codigo, r.puntuable], ["ACEPTADA_CON_PUNTOS", "PALABRA_ENCONTRADA", true]);
});

test("CO-2: FUERA_DE_LISTA: rechazada, sin evento, sin puntos ni penalidad; no entra en encontradas", () => {
  const p = enviarTodas(iniciadaCO(), ["mano", "nata"]).partida;
  for (const w of FUERA) rechazoLimpio(p, w, "FUERA_DE_LISTA");
  assert.deepEqual(tab(p).progreso, { encontradas: 2, total: LISTA.length });
  // y después sigue todo igual: se puede encontrar la siguiente
  assert.equal(enviar(p, "tomate", T0 + 600).codigo, "PALABRA_ENCONTRADA");
});

test("CO-3: formas con pronombres pegados formables con el panel: FUERA_DE_LISTA (D11)", () => {
  const p = iniciadaCO();
  for (const w of [...ENCLITICOS, "TÓMAME", " anótame "]) rechazoLimpio(p, w, "FUERA_DE_LISTA");
  const fin = enviarTodas(p, LISTA).partida;
  for (const w of ENCLITICOS) assert.ok(!(tab(fin, T0 + 100).encontradas as string[]).includes(w));
});

test("CO-4: repetida con y sin tilde, mayúsculas o espacios: YA_ENCONTRADA", () => {
  const p = enviarTodas(iniciadaCO(), ["mano", "mañana"]).partida;
  for (const w of ["mano", "MANO", " mano ", "máno", "Máñana", "man\u0303ana"]) rechazoLimpio(p, w, "YA_ENCONTRADA");
  assert.equal(p.eventos.filter((e) => e.tipo === "accion").length, 2);
});

test("CO-5: encontrar todas es finalizadora completa; acción y fin consecutivos con el mismo en (P-8)", () => {
  for (const orden of [LISTA, [...LISTA].reverse()]) {
    const { partida, ultimo } = enviarTodas(iniciadaCO(), orden);
    assert.deepEqual([ultimo.tipo, ultimo.motivoFin, ultimo.puntuable], ["FINALIZADORA", "completa", true]);
    const [a, f] = partida.eventos.slice(-2);
    assert.deepEqual([a.tipo, f.tipo, f.secuencia - a.secuencia, f.en - a.en], ["accion", "fin", 1, 0]);
    assert.equal(partida.estado.ciclo, "terminada");
  }
});

test("CO-6: la vista pública nunca incluye pendientes: en cada paso y al terminar", () => {
  let p = iniciadaCO();
  sinFiltraciones(p, T0);
  for (const w of LISTA.slice(0, 5)) {
    p = enviarTodas(p, [w]).partida;
    sinFiltraciones(p, p.eventos.at(-1)!.en);
  }
  sinFiltraciones(p, VENCE_CO + 5);                    // vencida sin sincronizar
  sinFiltraciones(sincronizar(p, VENCE_CO).partida, VENCE_CO + 5);  // terminada por tiempo
  const r = enviar(p, "anota", T0 + 30_000);           // la vista de un rechazo tampoco
  for (const h of hojasDe(r.vista)) assert.ok(!FUERA.includes(h as string));
});

test("CO-7: el progreso coincide con el total y sube de a uno", () => {
  let p = iniciadaCO();
  assert.deepEqual(tab(p, T0).progreso, { encontradas: 0, total: LISTA.length });
  LISTA.forEach((w, i) => {
    p = enviarTodas(p, [w]).partida;
    assert.deepEqual(tab(p, p.eventos.at(-1)!.en).progreso, { encontradas: i + 1, total: LISTA.length });
    assert.deepEqual(tab(p, p.eventos.at(-1)!.en).encontradas, LISTA.slice(0, i + 1));
  });
});

test("CO-8: 200 envíos inválidos seguidos dejan la partida idéntica y sin eventos", () => {
  const p = enviarTodas(iniciadaCO(), ["mano"]).partida;
  const malos: unknown[] = [3, null, "ma", "tomo", "pata", "mano", ...FUERA, ...INEXISTENTES, "", "  ", "ma no", "a".repeat(500)];
  let q = p;
  for (let i = 0; i < 200; i++) {
    const r = enviar(q, malos[i % malos.length], T0 + 10 + i);
    assert.equal(r.tipo, "RECHAZADA");
    q = r.partida;
  }
  assert.deepEqual(foto(q), foto(p));
});

test("CO-9: contenido inconsistente da ERROR_CONTENIDO (O-6)", () => {
  const b = contenidoCO();
  const casos: [string, unknown][] = [
    ["panel de 6", { ...b, letras: LETRAS.slice(0, 6) }],
    ["panel de 8", { ...b, letras: [...LETRAS, "s"] }],
    ["letra repetida", { ...b, letras: [...LETRAS.slice(0, 6), "t"] }],
    ["letra de dos caracteres", { ...b, letras: [...LETRAS.slice(0, 6), "ch"] }],
    ["letra en mayúscula", { ...b, letras: [...LETRAS.slice(0, 6), "E"] }],
    ["letra con tilde", { ...b, letras: [...LETRAS.slice(0, 6), "é"] }],
    ["central fuera del panel", { ...b, central: "s" }],
    ["central vacía", { ...b, central: "" }],
    ["palabra en las dos", { ...b, fueraDeLista: [...FUERA, "mano"] }],
    ["palabra sin central", { ...b, lista: [...LISTA, "tomo"] }],
    ["palabra con letra fuera", { ...b, lista: [...LISTA, "pata"] }],
    ["palabra de 3 letras", { ...b, lista: [...LISTA, "ata"] }],
    ["palabra no normalizada", { ...b, lista: [...LISTA, "tomáte"] }],
    ["palabra en mayúsculas", { ...b, fueraDeLista: [...FUERA, "MOTA"] }],
    ["fuera de lista corta", { ...b, fueraDeLista: [...FUERA, "ato"] }],
    ["repetida en la lista", { ...b, lista: [...LISTA, "mano"] }],
    ["lista vacía", { ...b, lista: [] }],
    ["campo extra", { ...b, excluidas: [{ palabra: "teta", motivo: "vulgar" }] }],
    ["no es objeto", null],
  ];
  for (const [nombre, c] of casos) {
    const r = nucleoCO.crearPartida(defCO(c), "diaria", PARAMS_CO, "p");
    assert.equal(r.ok, false, nombre);
    if (!r.ok) assert.equal(r.codigo, "ERROR_CONTENIDO", nombre);
  }
  assert.ok(nucleoCO.crearPartida(defCO({ ...b, fueraDeLista: [] }), "diaria", PARAMS_CO, "p").ok, "fueraDeLista vacío es válido");
});

test("CO-10: clasificación de la fila Constructor (§1.5)", () => {
  const p = iniciadaCO();
  for (const w of [{}, "ma", "tomo", "pata", "anota", "tanteo"]) assert.equal(enviar(p, w, T0 + 1).tipo, "RECHAZADA");
  const uno = enviarTodas(p, ["mano"]);
  assert.deepEqual([uno.ultimo.tipo, uno.ultimo.puntuable], ["ACEPTADA_CON_PUNTOS", true]);
  assert.equal(enviar(uno.partida, "mano", T0 + 9).tipo, "RECHAZADA");
  assert.equal(enviarTodas(p, LISTA).ultimo.tipo, "FINALIZADORA");
  // nunca hay aceptadas sin puntos en Constructor
  assert.ok(enviarTodas(p, LISTA).partida.eventos.every((e) => e.tipo !== "accion" || (e.datos as any).resultado.tipo !== "ACEPTADA_SIN_PUNTOS"));
});

test("CO-11: replay y coherencia específica", () => {
  const completa = enviarTodas(iniciadaCO(), LISTA).partida;
  const porTiempo = sincronizar(enviarTodas(iniciadaCO(), ["mano", "nata"]).partida, VENCE_CO + 1).partida;
  const enCurso = enviarTodas(iniciadaCO(), ["mañana", "tomate", "tanto"]).partida;
  for (const p of [completa, porTiempo, enCurso]) {
    const r = rec(p);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle}: ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    assert.deepEqual(vista(r.partida, T0 + 50_000, "completa"), vista(p, T0 + 50_000, "completa"));
  }
  const d = (eventos: unknown[], cabecera: unknown = enCurso.cabecera) => detalle(reconstruir(defCO(), cabecera as any, eventos as any));
  const ev = foto(enCurso.eventos) as any[];
  // una "encontrada" que no está en la lista (fuera de lista o inexistente)
  for (const w of ["anota", BLOQUEADA, "tanteo"]) {
    const falso = foto(ev);
    falso.at(-1).datos.accion.palabra = w;
    assert.equal(d(falso), "EVENTO_NO_VALIDO", w);
  }
  // una encontrada duplicada
  const dup = [...ev, { ...foto(ev.at(-1)), secuencia: ev.length + 1, en: ev.at(-1).en + 1 }];
  assert.equal(d(dup), "EVENTO_NO_VALIDO");
  // la última sin su fin
  assert.equal(d(foto(completa.eventos).slice(0, -1), completa.cabecera), "CIERRE_FALTANTE");
  // largoMinimo no oficial
  for (const n of [3, 5]) assert.equal(d(ev, { ...enCurso.cabecera, parametros: { ...PARAMS_CO, largoMinimo: n } }), "CONTEXTO_INCOHERENTE");
  // caché alterada
  const alterada = foto(enCurso.estado) as any; alterada.disciplina.encontradas.pop();
  assert.equal(detalle(reconstruir(defCO(), enCurso.cabecera, enCurso.eventos, alterada)), "CACHE_DISTINTA");
});

test("CO-12: campos de la huella", () => {
  const h = (contenido: unknown) =>
    calcularHuella({ contexto: "diaria", disciplina: "constructor", versionReglas: 1, parametros: PARAMS_CO, contenido }, ESQUEMA_1.constructor).valor;
  const b = contenidoCO();
  const valor = h(b);
  assert.equal(nuevaCO().cabecera.huella.valor, valor);
  assert.notEqual(h({ ...b, central: "m" }), valor);
  assert.notEqual(h({ ...b, letras: [...LETRAS.slice(0, 6), "s"] }), valor);
  assert.notEqual(h({ ...b, letras: [...LETRAS].reverse() }), valor);  // el orden del panel cuenta
  assert.notEqual(h({ ...b, lista: LISTA.slice(1) }), valor);
  assert.notEqual(h({ ...b, fueraDeLista: FUERA.slice(1) }), valor);
  assert.notEqual(h({ ...b, lista: LISTA.slice(1), fueraDeLista: [...FUERA, LISTA[0]] }), valor);  // pasar una palabra de conjunto
  assert.equal(h({ ...b, lista: [...LISTA].reverse(), fueraDeLista: [...FUERA].reverse() }), valor);
});

test("CO-13: normalización: tildes, diéresis, NFD, mayúsculas; ñ distinta de n", () => {
  const p = iniciadaCO();
  assert.equal(enviar(p, "Tomáte", T0 + 1).codigo, "PALABRA_ENCONTRADA");
  assert.equal(enviar(p, "mäte", T0 + 1).codigo, "PALABRA_ENCONTRADA");
  const nfd = enviar(p, "MAN\u0303ANA", T0 + 1);
  assert.equal(nfd.codigo, "PALABRA_ENCONTRADA");
  assert.deepEqual(tab(nfd.partida).encontradas, ["mañana"]);   // la forma normalizada (L-1)
  assert.equal(enviar(nfd.partida, "mañana", T0 + 2).codigo, "YA_ENCONTRADA");
  rechazoLimpio(p, "manana", "NO_EXISTE");                       // sin ñ no es mañana
  // panel sin ñ: la ñ es una letra fuera del panel
  const sinEnie = contenidoCO({ letras: ["t", "o", "m", "a", "s", "n", "e"], lista: ["mano", "nata"], fueraDeLista: ["manto"] });
  const q = iniciadaCO("diaria", defCO(sinEnie));
  for (const w of ["mañana", "maña", "MAÑO"]) rechazoLimpio(q, w, "LETRA_FUERA");
  assert.equal(enviar(q, "máno", T0 + 1).codigo, "PALABRA_ENCONTRADA");
});

test("CO-14: la central y las demás letras se pueden repetir", () => {
  const p = iniciadaCO();
  for (const w of ["nata", "mañana", "tanto", "tomate"]) assert.equal(enviar(p, w, T0 + 1).codigo, "PALABRA_ENCONTRADA", w);
  rechazoLimpio(p, "aaaa", "NO_EXISTE");
});

test("CO-15: límites de largo: mínimo 4, sin máximo, entrada enorme sin rastro", () => {
  const p = iniciadaCO();
  for (const w of ["", " ", "    ", "a", "ma", "ata", " ata "]) rechazoLimpio(p, w, "MUY_CORTA");
  assert.equal(enviar(p, "mate", T0 + 1).codigo, "PALABRA_ENCONTRADA");       // 4 letras
  assert.equal(enviar(p, "montaña", T0 + 1).codigo, "PALABRA_ENCONTRADA");    // 7 letras
  rechazoLimpio(p, "año", "MUY_CORTA");                                        // la ñ cuenta 1
  rechazoLimpio(p, "mana".repeat(250), "NO_EXISTE");                           // 1000 letras
  rechazoLimpio(p, "x".repeat(1000), "FALTA_CENTRAL");
});

test("CO-16: espacios internos, guiones y dígitos son letras fuera del panel", () => {
  const p = iniciadaCO();
  for (const w of ["ma no", "ma-no", "mano1", "ma\tno", "mano!"]) rechazoLimpio(p, w, "LETRA_FUERA");
});

test("CO-17: acción mal formada: ACCION_INVALIDA sin cambios", () => {
  const p = iniciadaCO();
  const antes = foto(p);
  for (const a of [{}, { palabra: 3 }, { palabra: null }, { palabra: ["mano"] }, { texto: "mano" }, { palabra: "mano", extra: 1 }]) {
    const r = aplicar(p, { secuencia: p.eventos.length, ...a }, T0 + 1);
    assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "ACCION_INVALIDA"], JSON.stringify(a));
    assert.deepEqual(foto(r.partida), antes);
  }
  const reglas = crearConstructor();
  const e = reglas.estadoInicial(contenidoCO(), PARAMS_CO, 1);
  for (const a of [null, "mano", 5, [{ palabra: "mano" }]]) assert.deepEqual(reglas.evaluar(e, a, {} as any), { rechazo: "ACCION_INVALIDA" });
});

test("CO-18: una palabra excluida a propósito es indistinguible de cualquier otra fuera de lista (O-2)", () => {
  const p = enviarTodas(iniciadaCO(), ["mano"]).partida;
  const a = rechazoLimpio(p, BLOQUEADA, "FUERA_DE_LISTA");
  const b = rechazoLimpio(p, "meta", "FUERA_DE_LISTA");
  assert.deepEqual(foto(a), foto(b));
  rechazoLimpio(p, "TÉTA", "FUERA_DE_LISTA");
});

test("CO-19: formable pero en ningún conjunto: NO_EXISTE", () => {
  const p = iniciadaCO();
  for (const w of INEXISTENTES) rechazoLimpio(p, w, "NO_EXISTE");
});

test("CO-20: tiempo: cierre en venceEn, cierre pendiente y encontradas conservadas", () => {
  const p = enviarTodas(iniciadaCO(), ["mano", "nata"]).partida;
  assert.equal(enviar(p, "tomate", VENCE_CO - 1).codigo, "PALABRA_ENCONTRADA");
  const r = enviar(p, "tomate", VENCE_CO);
  assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "TIEMPO_AGOTADO"]);
  assert.deepEqual(r.partida.eventos.at(-1), { secuencia: p.eventos.length + 1, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE_CO });
  const pendiente = vista(p, VENCE_CO + 10);
  assert.deepEqual([pendiente.cierrePendiente, pendiente.ciclo, pendiente.tiempoRestanteMs], [true, "terminada", 0]);
  const s = sincronizar(p, VENCE_CO + 10).partida;
  assert.deepEqual([s.estado.ciclo, s.estado.motivoFin], ["terminada", "tiempo"]);
  assert.deepEqual(tab(s, VENCE_CO + 10).encontradas, ["mano", "nata"]);
  assert.equal(enviar(s, "tomate", VENCE_CO + 20).codigo, "PARTIDA_TERMINADA");
});

test("CO-21: práctica igual que diaria: mismos parámetros y misma vista; otra huella (O-3)", () => {
  const reglas = crearConstructor();
  assert.deepEqual(reglas.versiones[1].parametrosOficiales("practica"), reglas.versiones[1].parametrosOficiales("diaria"));
  const juego = ["mano", "tomate"];
  const d = enviarTodas(iniciadaCO("diaria"), juego).partida;
  const pr = enviarTodas(iniciadaCO("practica"), juego).partida;
  assert.notEqual(d.cabecera.huella.valor, pr.cabecera.huella.valor);
  assert.deepEqual(d.estado, pr.estado);
  const fd = sincronizar(d, VENCE_CO).partida, fp = sincronizar(pr, VENCE_CO).partida;
  assert.deepEqual(vista(fd, VENCE_CO), vista(fp, VENCE_CO));
  sinFiltraciones(fp, VENCE_CO);
  // una partida de práctica presentada como diaria
  assert.equal(detalle(reconstruir(defCO(), { ...foto(pr.cabecera), contexto: "diaria" }, foto(pr.eventos))), "CONTENIDO_DISTINTO");
});

test("CO-22: propiedades con semilla (500 partidas)", () => {
  const rnd = azar(20261224);
  const variantes = (w: string) => [w, w.toUpperCase(), ` ${w} `, w.replace("a", "á")];
  const finales: Record<string, number> = {};
  for (let k = 0; k < 500; k++) {
    let p = iniciadaCO();
    let t = T0;
    let progreso = 0;
    const plan = rnd.real() < 0.4 ? [...LISTA].sort(() => rnd.real() - 0.5) : [];
    const pasos = 3 + rnd.entero(45);
    for (let paso = 0; paso < pasos; paso++) {
      t += 1 + rnd.entero(rnd.real() < 0.05 ? 40_000 : 2_000);
      const x = rnd.real();
      const w = plan.length && x < 0.7 ? plan.shift()!
        : x < 0.8 ? rnd.elegir(LISTA) : x < 0.88 ? rnd.elegir(FUERA) : x < 0.94 ? rnd.elegir(INEXISTENTES)
        : rnd.elegir(["ma", "tomo", "pata", "ma no", ""]);
      const palabra: unknown = rnd.real() < 0.02 ? 7 : rnd.elegir(variantes(w));
      const antes = foto(p);
      const r = enviar(p, palabra, t);
      assert.deepEqual(r.vista, vista(r.partida, t, "publica"));                                 // V-5
      const f = foto(r.partida); vista(r.partida, t + 1); assert.deepEqual(foto(r.partida), f);   // V-1
      if (r.tipo === "RECHAZADA" && r.cierre === undefined) assert.deepEqual(foto(r.partida), antes);
      if (FUERA.includes(w) && r.cierre === undefined && r.codigo !== "PARTIDA_TERMINADA" && typeof palabra === "string") assert.equal(r.codigo, "FUERA_DE_LISTA");
      p = r.partida;
      const tb = tab(p, t);
      assert.ok(tb.progreso.encontradas >= progreso);
      progreso = tb.progreso.encontradas;
      assert.equal(new Set(tb.encontradas).size, tb.encontradas.length);
      for (const e of tb.encontradas) assert.ok(LISTA.includes(e));
      sinFiltraciones(p, t);
      const v1 = vista(p, t + 30_000), v2 = vista(sincronizar(p, t + 30_000).partida, t + 30_000);   // V-2
      assert.deepEqual({ ...v1, cierrePendiente: false }, v2);
      if (p.estado.ciclo === "terminada") break;
    }
    const r = rec(p);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle} ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    const fin = p.estado.motivoFin ?? "en-curso";
    finales[fin] = (finales[fin] ?? 0) + 1;
  }
  for (const m of ["completa", "tiempo", "en-curso"]) assert.ok((finales[m] ?? 0) >= 10, `${m}: ${finales[m] ?? 0}`);
});

test("CO-23: la vista completa trae las pendientes; la pública ni fueraDeLista ni su tamaño", () => {
  const p = enviarTodas(iniciadaCO(), ["tomate", "mano"]).partida;
  const c = vista(p, T0 + 100, "completa").tablero as any;
  assert.deepEqual([...c.pendientes, ...c.encontradas].sort(), [...LISTA].sort());
  assert.equal(c.pendientes.length, LISTA.length - 2);
  const v = sinFiltraciones(p, T0 + 100);
  assert.deepEqual(v.tablero.encontradas, ["tomate", "mano"]);
  assert.deepEqual(v.tablero.letras, LETRAS);
  assert.equal(v.tablero.central, "a");
});

test("CO-24: exhaustiva: ninguna de fueraDeLista llega a encontrada; toda palabra de la lista se puede encontrar", () => {
  const reglas = crearConstructor();
  let e = reglas.estadoInicial(contenidoCO(), PARAMS_CO, 1);
  const ctx = { parametros: PARAMS_CO } as any;
  for (const w of LISTA) {
    for (const f of FUERA) assert.deepEqual(reglas.evaluar(e, { palabra: f }, ctx), { rechazo: "FUERA_DE_LISTA" }, f);
    for (const l of LISTA) {
      const r = reglas.evaluar(e, { palabra: l }, ctx);
      if (e.encontradas.includes(l)) assert.deepEqual(r, { rechazo: "YA_ENCONTRADA" });
      else assert.ok("estado" in r && r.codigo === "PALABRA_ENCONTRADA", l);
    }
    const r = reglas.evaluar(e, { palabra: w }, ctx);
    assert.ok("estado" in r);
    e = r.estado;
  }
  assert.deepEqual([...e.encontradas].sort(), [...LISTA].sort());
  for (const f of FUERA) assert.ok(!e.encontradas.includes(f));
});
