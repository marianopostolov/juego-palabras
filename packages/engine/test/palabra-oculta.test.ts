// E3.2 Palabra oculta: PO-1 a PO-21 (E2 §5.2 con las enmiendas de docs/e2-enmiendas-e3.2.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularHuella, ESQUEMA_1 } from "../src/contenido/huella/index.ts";
import { crearPalabraOculta, evaluarLetras, RECHAZOS_PO } from "../src/disciplinas/palabra-oculta/index.ts";
import { crearNucleo, type Partida } from "../src/nucleo/index.ts";
import { azar, foto } from "./ayuda.ts";
import {
  cadenasDe, defPO, FORMAS, iniciadaPO, intentar, jugarPO, LEXICO, lexicoDe, nucleoPO, nuevaPO, PARAMS, referencia,
  T0, VENCE_PO,
} from "./ayuda-po.ts";

const { vista, sincronizar, reconstruir, aplicar } = nucleoPO;
const SEIS_FALLOS = ["camino", "cambio", "cortes", "cartón", "dámelo", "cartas"];
const estados = (r: { vista: { tablero: any } }, i = -1) => r.vista.tablero.intentos.at(i).letras.map((l: any) => l.estado);

/** Reconstruye desde JSON (como si se hubiera guardado) y devuelve el resultado. */
const rec = (p: Partida, n = nucleoPO, def = defPO(p.estado.disciplina && (p.estado.disciplina as any).objetivo)) =>
  n.reconstruir(def, JSON.parse(JSON.stringify(p.cabecera)), JSON.parse(JSON.stringify(p.eventos)));
const detalle = (r: ReturnType<typeof rec>) => (r.ok ? "OK" : r.detalle);

test("PO-1: acierto en el 1.er y en el 6.º intento (finalizadora, resuelta, puntuable)", () => {
  const p = iniciadaPO();
  const r = intentar(p, "camión", T0 + 500);
  assert.equal(r.tipo, "FINALIZADORA");
  assert.equal(r.codigo, "INTENTO_CORRECTO");
  assert.equal(r.motivoFin, "resuelta");
  assert.equal(r.puntuable, true);
  const [acc, fin] = r.partida.eventos.slice(-2);
  assert.equal(acc.tipo, "accion");
  assert.equal(fin.tipo, "fin");
  assert.equal(fin.secuencia, acc.secuencia + 1);
  assert.equal(fin.en, acc.en);
  assert.deepEqual(estados(r), Array(6).fill("correcta"));

  const cinco = jugarPO(iniciadaPO(), SEIS_FALLOS.slice(0, 5)).partida;
  const r6 = intentar(cinco, "camion", T0 + 7000);
  assert.equal(r6.tipo, "FINALIZADORA");
  assert.equal(r6.motivoFin, "resuelta");
  assert.equal(r6.vista.tablero.intentosRestantes, 0);
});

test("PO-2: 6 fallos terminan sin-intentos; la vista pública no contiene el objetivo en ninguna propiedad", () => {
  const { partida, ultimo } = jugarPO(iniciadaPO(), SEIS_FALLOS);
  assert.equal(ultimo.tipo, "FINALIZADORA");
  assert.equal(ultimo.codigo, "INTENTO_FALLIDO");
  assert.equal(ultimo.motivoFin, "sin-intentos");
  assert.equal(ultimo.puntuable, false); // DP-4: mientras P-10 siga pendiente
  const prohibidas = new Set(["camión", "camion"]);
  for (const v of [ultimo.vista, vista(partida, T0 + 8000, "publica")]) {
    assert.deepEqual(cadenasDe(v).filter((s) => prohibidas.has(s)), []);
    assert.equal(v.tablero.objetivo, null);
  }
  assert.equal(vista(partida, T0 + 8000, "completa").tablero.objetivo, "camión");
  // también en curso
  const enCurso = jugarPO(iniciadaPO(), ["camino"]).partida;
  assert.deepEqual(cadenasDe(vista(enCurso, T0 + 2000)).filter((s) => prohibidas.has(s)), []);
});

test("PO-3: letras repetidas con el algoritmo de dos pasadas", () => {
  // la primera r (de izquierda a derecha) toma la única r disponible del objetivo
  assert.deepEqual(evaluarLetras("perro", "pesar").map((l) => l.estado), ["correcta", "correcta", "presente", "ausente", "ausente"]);
  assert.deepEqual(evaluarLetras("lleno", "llama").map((l) => l.estado), ["correcta", "correcta", "ausente", "ausente", "ausente"]);
  // doble en el intento contra una sola en el objetivo: solo la primera disponible
  assert.deepEqual(evaluarLetras("pasar", "perla").map((l) => l.estado), ["correcta", "presente", "ausente", "ausente", "presente"]);
  // una sola en el intento contra doble en el objetivo
  assert.deepEqual(evaluarLetras("plaza", "pasar").map((l) => l.estado), ["correcta", "ausente", "presente", "ausente", "presente"]);
  for (const [g, o] of [["perro", "pesar"], ["lleno", "llama"], ["pasar", "perla"], ["plaza", "pasar"], ["papel", "pasar"]]) {
    assert.deepEqual(evaluarLetras(g, o).map((l) => l.estado), referencia(g, o), `${g}/${o}`);
  }
  // a través del motor
  const r = intentar(iniciadaPO("pesar"), "perro", T0 + 1);
  assert.deepEqual(estados(r), ["correcta", "correcta", "presente", "ausente", "ausente"]);
});

test("PO-4: camion resuelve camión y se muestra camión", () => {
  const r = intentar(iniciadaPO("camión"), "camion", T0 + 1);
  assert.equal(r.motivoFin, "resuelta");
  assert.equal(r.vista.tablero.objetivo, "camión");
  assert.equal(r.vista.tablero.intentos[0].forma, "camion"); // DP-8: forma normalizada
});

test("PO-5: la ñ es otra letra (años ≠ anos, caño ≠ cano)", () => {
  const r = intentar(iniciadaPO("años"), "anos", T0 + 1);
  assert.equal(r.tipo, "ACEPTADA_SIN_PUNTOS");
  assert.deepEqual(estados(r), ["correcta", "ausente", "correcta", "correcta"]);
  assert.equal(intentar(iniciadaPO("anos"), "años", T0 + 1).tipo, "ACEPTADA_SIN_PUNTOS");
  assert.equal(intentar(iniciadaPO("caño"), "cano", T0 + 1).tipo, "ACEPTADA_SIN_PUNTOS");
  assert.equal(intentar(iniciadaPO("caño"), "CAÑO", T0 + 1).motivoFin, "resuelta");
});

test("PO-6: LARGO_INCORRECTO y CARACTERES_INVALIDOS", () => {
  const p = iniciadaPO();
  assert.equal(intentar(p, "perro", T0 + 1).codigo, "LARGO_INCORRECTO");
  assert.equal(intentar(p, "camisas", T0 + 1).codigo, "LARGO_INCORRECTO");
  for (const malo of ["cam1on", "cam on", "cami😀n", "camiòn", "camiçn", "cami\u200bon", "cami-n", "cami'n", "", "   ", "İstanb"]) {
    assert.equal(intentar(p, malo, T0 + 1).codigo, "CARACTERES_INVALIDOS", JSON.stringify(malo));
  }
});

test("PO-7: NO_EXISTE y REPETIDA no consumen intento ni cambian la partida", () => {
  const p = jugarPO(iniciadaPO(), ["camino"]).partida;
  const antes = foto(p);
  for (const [w, codigo] of [["cxmion", "NO_EXISTE"], ["camino", "REPETIDA"], ["CAMINO", "REPETIDA"]]) {
    const r = intentar(p, w, T0 + 2000);
    assert.equal(r.tipo, "RECHAZADA");
    assert.equal(r.codigo, codigo);
    assert.deepEqual(foto(r.partida), antes);
    assert.equal(r.vista.tablero.intentosRestantes, 5);
  }
});

test("PO-8: forma con pronombres pegados del largo correcto, aceptada (D11)", () => {
  const r = intentar(iniciadaPO(), "dámelo", T0 + 1);
  assert.equal(r.tipo, "ACEPTADA_SIN_PUNTOS");
  assert.equal(intentar(iniciadaPO(), "damelo", T0 + 1).tipo, "ACEPTADA_SIN_PUNTOS");
});

test("PO-9: cortes y cortés son un solo intento", () => {
  const p = jugarPO(iniciadaPO(), ["cortes"]).partida;
  assert.equal(intentar(p, "cortés", T0 + 2000).codigo, "REPETIDA");
  const q = jugarPO(iniciadaPO(), ["cortés"]).partida;
  assert.equal(intentar(q, "cortes", T0 + 2000).codigo, "REPETIDA");
});

test("PO-10: mayúsculas, espacios en los bordes, tildes y ñ en NFD, diéresis", () => {
  for (const w of ["CAMIÓN", "  camión\t", "camio\u0301n", "CAMIO\u0301N", "Camion"]) {
    assert.equal(intentar(iniciadaPO(), w, T0 + 1).motivoFin, "resuelta", JSON.stringify(w));
  }
  for (const w of ["man\u0303ana", "MAN\u0303ANA", "MAÑANA", " mañana "]) {
    assert.equal(intentar(iniciadaPO("mañana"), w, T0 + 1).motivoFin, "resuelta", JSON.stringify(w));
  }
  for (const w of ["pingüe", "pingue", "PINGU\u0308E", "PINGÜE"]) {
    assert.equal(intentar(iniciadaPO("pingüe"), w, T0 + 1).motivoFin, "resuelta", JSON.stringify(w));
  }
  assert.equal(intentar(iniciadaPO("cigüeña"), "CIGU\u0308EN\u0303A", T0 + 1).motivoFin, "resuelta");
});

test("PO-11: el teclado no retrocede de estado", () => {
  // objetivo "pesar": "perla" deja p y e en correcta; los siguientes las usan en otras posiciones
  const { partida } = jugarPO(iniciadaPO("pesar"), ["perla", "papel", "plaza", "piano"]);
  const t = vista(partida, T0 + 9000).tablero.teclado;
  assert.equal(t.p, "correcta");
  assert.equal(t.e, "correcta");
  assert.equal(t.a, "presente");
  assert.equal(t.r, "presente");
  assert.equal(t.l, "ausente");
  // en cada paso, ninguna letra baja
  const rango: Record<string, number> = { ausente: 0, presente: 1, correcta: 2 };
  let q = iniciadaPO("pesar");
  let previo: Record<string, string> = {};
  for (const [i, w] of ["plaza", "piano", "papel", "perla"].entries()) {
    q = intentar(q, w, T0 + 1000 * (i + 1)).partida;
    const ahora = vista(q, T0 + 1000 * (i + 1)).tablero.teclado;
    for (const [k, v] of Object.entries(previo)) assert.ok(rango[ahora[k]] >= rango[v], `${k}: ${v} → ${ahora[k]}`);
    previo = ahora;
  }
});

test("PO-12: contenido inválido da ERROR_CONTENIDO (enmienda B-3)", () => {
  const casos: [string, unknown][] = [
    ["vacío", ""], ["3 letras", "año"], ["8 letras", "camiones"], ["mayúsculas", "Camión"], ["NFD", "camio\u0301n"],
    ["fuera del alfabeto", "camiòn"], ["con espacio", "ca mion"], ["no es cadena", 7], ["fuera del léxico", "barco"],
  ];
  for (const [nombre, objetivo] of casos) {
    const r = nucleoPO.crearPartida({ ...defPO("x"), contenido: { objetivo, lexico: { id: LEXICO.id, huella: LEXICO.huella } } }, "diaria", PARAMS, "p");
    assert.equal(r.ok, false, nombre);
    if (!r.ok) assert.equal(r.codigo, "ERROR_CONTENIDO", nombre);
  }
  // los válidos de 4 y 7 letras
  assert.ok(nucleoPO.crearPartida(defPO("mesa"), "diaria", PARAMS, "p").ok);
  assert.ok(nucleoPO.crearPartida(defPO("cigüeña"), "diaria", PARAMS, "p").ok);
});

test("PO-13: clasificación de cada caso de la fila de Palabra oculta (§1.5, B-5)", () => {
  const p = iniciadaPO();
  const casos: [unknown, string, string][] = [
    [{ otra: 1 }, "RECHAZADA", "ACCION_INVALIDA"],
    ["c4mion", "RECHAZADA", "CARACTERES_INVALIDOS"],
    ["perro", "RECHAZADA", "LARGO_INCORRECTO"],
    ["xxxxxx", "RECHAZADA", "NO_EXISTE"],
    ["camino", "ACEPTADA_SIN_PUNTOS", "INTENTO_FALLIDO"],
    ["camión", "FINALIZADORA", "INTENTO_CORRECTO"],
  ];
  for (const [w, tipo, codigo] of casos) {
    const r = typeof w === "string" ? intentar(p, w, T0 + 1) : aplicar(p, { secuencia: p.eventos.length, ...(w as object) }, T0 + 1);
    assert.equal(r.tipo, tipo, String(w));
    assert.equal(r.codigo, codigo, String(w));
  }
  const repetida = intentar(jugarPO(p, ["camino"]).partida, "camino", T0 + 2000);
  assert.deepEqual([repetida.tipo, repetida.codigo], ["RECHAZADA", "REPETIDA"]);
  const sexto = jugarPO(p, SEIS_FALLOS).ultimo;
  assert.deepEqual([sexto.tipo, sexto.codigo, sexto.motivoFin, sexto.puntuable], ["FINALIZADORA", "INTENTO_FALLIDO", "sin-intentos", false]);
  // nunca hay ACEPTADA_CON_PUNTOS en Palabra oculta
  assert.ok(![...casos.map((c) => c[1])].includes("ACEPTADA_CON_PUNTOS"));
  assert.equal(RECHAZOS_PO.ACCION_INVALIDA, "ACCION_INVALIDA");
});

test("PO-14: replay y coherencia específica", () => {
  const resuelta = jugarPO(iniciadaPO(), ["camino", "camión"]).partida;
  const sinIntentos = jugarPO(iniciadaPO(), SEIS_FALLOS).partida;
  const porTiempo = sincronizar(jugarPO(iniciadaPO(), ["camino", "cambio"]).partida, VENCE_PO + 5).partida;
  const enCurso = jugarPO(iniciadaPO(), ["camino"]).partida;
  for (const p of [resuelta, sinIntentos, porTiempo, enCurso]) {
    const r = rec(p, nucleoPO, defPO("camión"));
    assert.ok(r.ok, r.ok ? "" : `${r.detalle}: ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    assert.deepEqual(vista(r.partida, T0 + 9000, "completa"), vista(p, T0 + 9000, "completa"));
  }
  const d = (eventos: unknown[], cabecera: unknown = enCurso.cabecera, def = defPO("camión")) =>
    detalle(reconstruir(def, cabecera as any, eventos as any));
  const ev = foto(enCurso.eventos) as any[];
  // intento inventado que las reglas rechazarían
  const inventado = (palabra: string) => [...ev, { secuencia: 3, tipo: "accion", en: T0 + 2000, datos: { accion: { palabra }, resultado: { tipo: "ACEPTADA_SIN_PUNTOS", codigo: "INTENTO_FALLIDO", puntuable: false } } }];
  assert.equal(d(inventado("xxxxxx")), "EVENTO_NO_VALIDO");
  assert.equal(d(inventado("camino")), "EVENTO_NO_VALIDO");
  // código cambiado
  const cambiado = foto(ev); cambiado[1].datos.resultado.codigo = "INTENTO_CORRECTO";
  assert.equal(d(cambiado), "EVENTO_NO_VALIDO");
  // sin-intentos después de 5 intentos
  const cinco = jugarPO(iniciadaPO(), SEIS_FALLOS.slice(0, 5)).partida;
  const falsoFin = [...foto(cinco.eventos), { secuencia: 7, tipo: "fin", en: T0 + 5000, datos: { motivo: "sin-intentos" } }];
  assert.equal(d(falsoFin, cinco.cabecera), "MOTIVO_FIN_INCORRECTO");
  // falta el fin del intento que resuelve
  assert.equal(d(foto(resuelta.eventos).slice(0, -1), resuelta.cabecera), "CIERRE_FALTANTE");
  // parámetros no oficiales
  assert.equal(d(ev, { ...enCurso.cabecera, parametros: { ...PARAMS, intentos: 7 } }), "CONTEXTO_INCOHERENTE");
  // caché alterada
  const alterada = foto(enCurso.estado) as any; alterada.disciplina.intentos = [];
  const rc = reconstruir(defPO("camión"), enCurso.cabecera, enCurso.eventos, alterada);
  assert.equal(detalle(rc), "CACHE_DISTINTA");
});

test("PO-15: campos de la huella (enmienda B-2)", () => {
  const h = (contenido: unknown) =>
    calcularHuella({ contexto: "diaria", disciplina: "palabra-oculta", versionReglas: 1, parametros: PARAMS, contenido }, ESQUEMA_1["palabra-oculta"]).valor;
  const base = defPO("camión").contenido as any;
  const valor = h(base);
  assert.equal(nuevaPO().cabecera.huella.valor, valor);
  assert.notEqual(h({ ...base, objetivo: "camino" }), valor);
  assert.notEqual(h({ ...base, objetivo: "camion" }), valor); // la tilde cuenta
  assert.notEqual(h({ ...base, lexico: { ...base.lexico, id: "otro" } }), valor);
  assert.notEqual(h({ ...base, lexico: { ...base.lexico, huella: "0000000000000000" } }), valor);
  // un campo fuera del esquema (por ejemplo, una pista) da ERROR_CONTENIDO
  const r = nucleoPO.crearPartida(defPO("camión", LEXICO, { pista: "vehículo" }), "diaria", PARAMS, "p");
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.codigo, "ERROR_CONTENIDO");
});

test("PO-16: tiempo: último milisegundo, vencimiento y nada después de resuelta", () => {
  const p = jugarPO(iniciadaPO(), ["camino"]).partida;
  assert.equal(intentar(p, "cambio", VENCE_PO - 1).tipo, "ACEPTADA_SIN_PUNTOS");
  assert.equal(intentar(p, "camión", VENCE_PO - 1).motivoFin, "resuelta");
  const r = intentar(p, "camión", VENCE_PO);
  assert.equal(r.tipo, "RECHAZADA");
  assert.equal(r.codigo, "TIEMPO_AGOTADO");
  assert.equal(r.partida.eventos.length, p.eventos.length + 1);
  assert.deepEqual(r.partida.eventos.at(-1), { secuencia: p.eventos.length + 1, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE_PO });
  assert.equal(r.vista.tablero.objetivo, null); // DP-5
  assert.deepEqual(cadenasDe(r.vista).filter((s) => s === "camión" || s === "camion"), []);
  // cierre pendiente: la vista pública tampoco revela
  const pendiente = vista(p, VENCE_PO + 10);
  assert.equal(pendiente.cierrePendiente, true);
  assert.equal(pendiente.tablero.objetivo, null);
  // después de resuelta, sincronizar no agrega nada
  const res = intentar(p, "camión", T0 + 5000).partida;
  const s = sincronizar(res, VENCE_PO + 1000);
  assert.equal(s.cierre, undefined);
  assert.deepEqual(s.partida, res);
});

test("PO-17: propiedades con semilla (500 partidas)", () => {
  const rnd = azar(20261222);
  const objetivos = FORMAS.filter((f) => f === f.toLowerCase());
  const extra = ["xxxxx", "c4mion", "", " ", "PERRO", "pe rro", "años", "cortés", "camio\u0301n", 3, null];
  const rango: Record<string, number> = { ausente: 0, presente: 1, correcta: 2 };
  const finales: Record<string, number> = {};
  for (let k = 0; k < 500; k++) {
    const objetivo = rnd.elegir(objetivos);
    let p = iniciadaPO(objetivo);
    let t = T0;
    const norm = (p.estado.disciplina as any).normalizado;
    const prohibidas = new Set([objetivo, norm]);
    const mismoLargo = FORMAS.filter((f) => Array.from(f.normalize("NFC")).length === Array.from(objetivo).length);
    let teclado: Record<string, string> = {};
    for (let paso = 0; paso < 14; paso++) {
      t += 1 + rnd.entero(rnd.real() < 0.1 ? 60_000 : 8_000);
      const x = rnd.real();
      const w = x < 0.6 ? rnd.elegir(mismoLargo) : x < 0.8 ? rnd.elegir(FORMAS) : rnd.elegir(extra);
      const antes = foto(p);
      const r = intentar(p, w, t);
      // V-5 y V-1
      assert.deepEqual(r.vista, vista(r.partida, t, "publica"));
      const fotoR = foto(r.partida);
      vista(r.partida, t + 1, "publica");
      assert.deepEqual(foto(r.partida), fotoR);
      if (r.tipo === "RECHAZADA" && r.cierre === undefined) assert.deepEqual(foto(r.partida), antes);
      if (r.tipo === "RECHAZADA" && r.cierre !== undefined) assert.equal(r.partida.eventos.length, antes.eventos.length + 1);
      p = r.partida;
      const tab = vista(p, t, "publica").tablero;
      assert.ok(tab.intentos.length <= 6);
      for (const i of tab.intentos) {
        assert.deepEqual(i.letras.map((l: any) => l.estado), referencia(i.forma, norm));
      }
      for (const [l, e] of Object.entries(teclado)) assert.ok(rango[tab.teclado[l]] >= rango[e]);
      teclado = tab.teclado;
      if (p.estado.motivoFin !== "resuelta") {
        assert.deepEqual(cadenasDe(vista(p, t, "publica")).filter((s) => prohibidas.has(s)), [], objetivo);
      }
      // V-2
      const v1 = vista(p, t + 50_000, "publica");
      const v2 = vista(sincronizar(p, t + 50_000).partida, t + 50_000, "publica");
      assert.deepEqual({ ...v1, cierrePendiente: false }, v2);
      if (p.estado.ciclo === "terminada") break;
    }
    // replay = aplicar paso a paso
    const r = reconstruir(defPO(objetivo), foto(p.cabecera), foto(p.eventos) as any);
    assert.ok(r.ok, r.ok ? "" : `${objetivo}: ${r.detalle} ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    finales[p.estado.motivoFin ?? "en-curso"] = (finales[p.estado.motivoFin ?? "en-curso"] ?? 0) + 1;
  }
  // la muestra cubre los tres finales y partidas sin terminar
  for (const m of ["resuelta", "sin-intentos", "tiempo", "en-curso"]) assert.ok((finales[m] ?? 0) >= 10, `${m}: ${finales[m] ?? 0}`);
});

test("PO-18: acción mal formada: ACCION_INVALIDA sin cambios", () => {
  const p = iniciadaPO();
  const antes = foto(p);
  const malas: unknown[] = [
    { secuencia: 1 }, { secuencia: 1, palabra: 7 }, { secuencia: 1, palabra: null }, { secuencia: 1, palabra: ["camión"] },
    { secuencia: 1, palabra: "camión", extra: true }, { secuencia: 1, texto: "camión" },
  ];
  for (const a of malas) {
    const r = aplicar(p, a, T0 + 1);
    assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "ACCION_INVALIDA"], JSON.stringify(a));
    assert.deepEqual(foto(r.partida), antes);
  }
});

test("PO-19: secuencias inválidas sobre Palabra oculta", () => {
  const p = jugarPO(iniciadaPO(), ["camino"]).partida;
  // reintento de red con la secuencia vieja
  const viejo = aplicar(p, { secuencia: 1, palabra: "cambio" }, T0 + 2000);
  assert.deepEqual([viejo.tipo, viejo.codigo], ["RECHAZADA", "SECUENCIA_INVALIDA"]);
  assert.deepEqual(foto(viejo.partida), foto(p));
  // antes de iniciar
  assert.equal(intentar(nuevaPO(), "camino", T0).codigo, "NO_INICIADA");
  // después de terminada
  const fin = intentar(p, "camión", T0 + 2000).partida;
  assert.equal(intentar(fin, "cambio", T0 + 3000).codigo, "PARTIDA_TERMINADA");
  // reloj que retrocede
  assert.equal(intentar(p, "cambio", T0 + 10).codigo, "TIEMPO_INVALIDO");
});

test("PO-20: léxico distinto: ERROR_CONTENIDO al crear y CONTENIDO_DISTINTO al reconstruir (B-4)", () => {
  // al crear: id distinto o huella distinta de la declarada
  const otroId = lexicoDe(FORMAS, "otro-lexico");
  const otraHuella = lexicoDe(FORMAS, LEXICO.id, "0123456789abcdef");
  for (const lex of [otroId, otraHuella]) {
    const r = nucleoPO.crearPartida(defPO("camión", lex), "diaria", PARAMS, "p");
    assert.equal(r.ok, false);
    if (!r.ok) { assert.equal(r.codigo, "ERROR_CONTENIDO"); assert.match(r.motivo, /léxico/); }
  }
  // al reconstruir con un núcleo cuyo léxico tiene otra huella, aunque ningún intento cambie de veredicto
  const p = jugarPO(iniciadaPO(), ["camino", "cambio"]).partida;
  const mismoContenidoOtraHuella = crearNucleo([crearPalabraOculta(lexicoDe(FORMAS, LEXICO.id, "0123456789abcdef"))]);
  const r1 = mismoContenidoOtraHuella.reconstruir(defPO("camión"), p.cabecera, p.eventos);
  assert.equal(detalle(r1), "CONTENIDO_DISTINTO");
  const otroIdNucleo = crearNucleo([crearPalabraOculta(lexicoDe(FORMAS, "otro-lexico", LEXICO.huella))]);
  assert.equal(detalle(otroIdNucleo.reconstruir(defPO("camión"), p.cabecera, p.eventos)), "CONTENIDO_DISTINTO");
  // y también si el otro léxico cambiaría veredictos (le falta "camino")
  const sinCamino = crearNucleo([crearPalabraOculta(lexicoDe(FORMAS.filter((f) => f !== "camino"), LEXICO.id))]);
  assert.equal(detalle(sinCamino.reconstruir(defPO("camión"), p.cabecera, p.eventos)), "CONTENIDO_DISTINTO");
  // con el mismo léxico, reconstruye
  assert.equal(detalle(nucleoPO.reconstruir(defPO("camión"), p.cabecera, p.eventos)), "OK");
});

test("PO-21: práctica se comporta como diaria, con otra huella y la misma visibilidad", () => {
  const d = jugarPO(iniciadaPO("camión", "diaria"), SEIS_FALLOS);
  const pr = jugarPO(iniciadaPO("camión", "practica"), SEIS_FALLOS);
  assert.notEqual(d.partida.cabecera.huella.valor, pr.partida.cabecera.huella.valor);
  assert.deepEqual(d.partida.estado, pr.partida.estado);
  assert.deepEqual(d.ultimo.vista, pr.ultimo.vista);
  assert.equal(pr.ultimo.vista.tablero.objetivo, null); // DP-6: la práctica no revela
  assert.equal(nucleoPO.crearPartida(defPO("camión"), "libre", PARAMS, "p").ok, false);
});

test("DP-7: una palabra bloqueada editorialmente se acepta como intento si está en el léxico", () => {
  const r = intentar(iniciadaPO("perro"), "polla", T0 + 1);
  assert.equal(r.tipo, "ACEPTADA_SIN_PUNTOS");
  // sin fórmula registrada, los puntos son null (A-5)
  assert.equal(r.vista.puntosAsegurados, null);
});
