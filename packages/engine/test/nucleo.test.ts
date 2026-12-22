// Pruebas del núcleo genérico (E2 §5.1): NU-1 a NU-10, NU-13, NU-14, NU-17 y NU-19 a NU-23.
// Se usa la disciplina de prueba de ayuda.ts; ninguna de las cuatro disciplinas reales.

import { test } from "node:test";
import assert from "node:assert/strict";
import { crearNucleo } from "../src/nucleo/index.ts";
import type { Cabecera, Estado, Evento, Partida, Resultado } from "../src/nucleo/index.ts";
import {
  accion, azar, definicion, disciplinaPrueba, DURACION, foto, iniciada, jugar, nucleo, nucleoSinPuntuacion, nueva,
  puntuacionPrueba, T0, VENCE,
} from "./ayuda.ts";

const { aplicar, iniciar, reconstruir, sincronizar, vista } = nucleo;
const TIPOS = new Set(["RECHAZADA", "ACEPTADA_SIN_PUNTOS", "ACEPTADA_CON_PUNTOS", "FINALIZADORA"]);

/** Reconstruye con la definición original y devuelve el detalle de la falla (o "OK"). */
function detalle(p: Pick<Partida, "cabecera" | "eventos">, meta = 3, estado?: Estado): string {
  const r = reconstruir(definicion(meta), p.cabecera, p.eventos, estado);
  return r.ok ? "OK" : r.detalle;
}
const conEventos = (p: Partida, eventos: unknown[]) => ({ cabecera: p.cabecera, eventos: eventos as Evento[] });
const sinCierrePendiente = (v: ReturnType<typeof vista>) => ({ ...v, cierrePendiente: null });

test("NU-1: iniciar dos veces no cambia iniciadaEn", () => {
  const p = iniciar(nueva(), T0);
  const q = iniciar(p, T0 + 500);
  assert.equal(q, p);
  assert.equal(q.estado.iniciadaEn, T0);
  assert.equal(q.eventos.length, 1);
});

test("NU-2: acción antes de iniciar se rechaza con NO_INICIADA", () => {
  const p = nueva();
  const antes = foto(p);
  const r = aplicar(p, { secuencia: 0, tipo: "sumar" }, T0);
  assert.equal(r.tipo, "RECHAZADA");
  assert.equal(r.codigo, "NO_INICIADA");
  assert.deepEqual(r.partida, antes);
});

test("NU-3: en venceEn − 1 ms vale; en venceEn se rechaza con TIEMPO_AGOTADO y cierre", () => {
  const p = iniciada();
  const vale = aplicar(p, accion(p, "nada"), VENCE - 1);
  assert.equal(vale.tipo, "ACEPTADA_SIN_PUNTOS");
  const tarde = aplicar(p, accion(p, "nada"), VENCE);
  assert.equal(tarde.tipo, "RECHAZADA");
  assert.equal(tarde.codigo, "TIEMPO_AGOTADO");
  assert.deepEqual(tarde.cierre, { secuencia: 2, en: VENCE });
});

test("NU-4: desconexión — vista proyecta el cierre sin guardarlo; sincronizar lo agrega", () => {
  const p = jugar(iniciada(), ["sumar"]);
  const antes = foto(p);
  const t = VENCE + 3_600_000;
  // (a) vista: terminada por tiempo, 0 ms, cierrePendiente; la entrada no cambia (V-1)
  const a = vista(p, t);
  assert.equal(a.ciclo, "terminada");
  assert.equal(a.motivoFin, "tiempo");
  assert.equal(a.tiempoRestanteMs, 0);
  assert.equal(a.cierrePendiente, true);
  assert.deepEqual(p, antes);
  // (b) sincronizar agrega exactamente un evento, el cierre en venceEn
  const s = sincronizar(p, t);
  assert.equal(s.partida.eventos.length, p.eventos.length + 1);
  assert.deepEqual(s.partida.eventos.at(-1), { secuencia: 3, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE });
  // (c) la vista de la partida sincronizada coincide, salvo cierrePendiente (V-2)
  const c = vista(s.partida, t);
  assert.equal(c.cierrePendiente, false);
  assert.deepEqual(sinCierrePendiente(c), sinCierrePendiente(a));
});

test("NU-5: secuencia repetida (reintento) se rechaza y la partida queda idéntica", () => {
  const p = iniciada();
  const primera = aplicar(p, { secuencia: 1, tipo: "nada" }, T0 + 1);
  assert.equal(primera.tipo, "ACEPTADA_SIN_PUNTOS");
  const q = primera.partida;
  const antes = foto(q);
  const reintento = aplicar(q, { secuencia: 1, tipo: "nada" }, T0 + 2);
  assert.equal(reintento.codigo, "SECUENCIA_INVALIDA");
  assert.equal(reintento.partida, q);
  assert.deepEqual(q, antes);
});

test("NU-6: secuencia con salto se rechaza", () => {
  const p = iniciada();
  assert.equal(aplicar(p, { secuencia: 5, tipo: "nada" }, T0 + 1).codigo, "SECUENCIA_INVALIDA");
  assert.equal(aplicar(p, { tipo: "nada" }, T0 + 1).codigo, "SECUENCIA_INVALIDA");
  assert.equal(aplicar(p, null, T0 + 1).codigo, "SECUENCIA_INVALIDA");
});

test("NU-7: acción después de terminada se rechaza con PARTIDA_TERMINADA", () => {
  const porRegla = jugar(iniciada(2), ["sumar", "sumar"]);
  assert.equal(porRegla.estado.ciclo, "terminada");
  assert.equal(aplicar(porRegla, accion(porRegla, "nada"), T0 + 10).codigo, "PARTIDA_TERMINADA");
  const porTiempo = sincronizar(iniciada(), VENCE).partida;
  assert.equal(aplicar(porTiempo, accion(porTiempo, "nada"), VENCE + 5).codigo, "PARTIDA_TERMINADA");
});

test("NU-8: replay genérico — reconstruir da el mismo estado (no iniciada, en curso, por regla, por tiempo)", () => {
  const casos: Partida[] = [
    nueva(),
    iniciada(),
    jugar(iniciada(), ["sumar", "nada"]),
    jugar(iniciada(2), ["nada", "sumar", "sumar"]),
    jugar(iniciada(), ["rendirse"]),
    sincronizar(jugar(iniciada(), ["sumar"]), VENCE + 99).partida,
  ];
  for (const p of casos) {
    const meta = (p.estado.disciplina as any).meta;
    const r = reconstruir(definicion(meta), p.cabecera, p.eventos, p.estado);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle}: ${r.motivo}`);
    assert.deepEqual(r.partida, p);
  }
});

test("NU-9: serializar a JSON y volver no cambia nada, y se sigue jugando igual", () => {
  const p = jugar(iniciada(), ["sumar", "nada"]);
  const q = JSON.parse(JSON.stringify(p)) as Partida;
  assert.deepEqual(q, p);
  const a = aplicar(p, accion(p, "sumar"), T0 + 50);
  const b = aplicar(q, accion(q, "sumar"), T0 + 50);
  assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(a)));
});

test("NU-10: coherencia genérica — listas manipuladas dan el detalle correcto", () => {
  const p = jugar(iniciada(), ["sumar", "nada"]);          // inicio, accion, accion
  const e = foto(p.eventos) as any[];
  const t = sincronizar(p, VENCE).partida;                   // … + cierre por tiempo
  const et = foto(t.eventos) as any[];
  const r = jugar(iniciada(2), ["sumar", "sumar"]);          // inicio, accion, accion, fin(completa)
  const er = foto(r.eventos) as any[];

  // secuencia rota
  assert.equal(detalle(conEventos(p, [e[0], { ...e[1], secuencia: 5 }, e[2]])), "SECUENCIA_ROTA");
  assert.equal(detalle(conEventos(p, [e[0], e[2]])), "SECUENCIA_ROTA");
  // inicio inválido: falta, duplicado, o con otra duración
  const sinInicio = [e[1], e[2]].map((x, i) => ({ ...x, secuencia: i + 1 }));
  assert.equal(detalle(conEventos(p, sinInicio)), "INICIO_INVALIDO");
  assert.equal(detalle(conEventos(p, [e[0], { ...e[0], secuencia: 2 }])), "INICIO_INVALIDO");
  assert.equal(detalle(conEventos(p, [{ ...e[0], datos: { ...e[0].datos, venceEn: VENCE + 1 } }])), "INICIO_INVALIDO");
  // tiempo fuera de orden
  assert.equal(detalle(conEventos(p, [e[0], { ...e[1], en: T0 + 5 }, { ...e[2], en: T0 + 4 }])), "TIEMPO_FUERA_DE_ORDEN");
  assert.equal(detalle(conEventos(p, [{ ...e[0] }, { ...e[1], en: T0 - 1 }])), "TIEMPO_FUERA_DE_ORDEN");
  // evento del jugador en o después de venceEn
  assert.equal(detalle(conEventos(p, [e[0], { ...e[1], en: VENCE }])), "EVENTO_FUERA_DE_TIEMPO");
  // cierre por tiempo inválido
  assert.equal(detalle(conEventos(t, [...et.slice(0, -1), { ...et.at(-1), en: VENCE + 1 }])), "CIERRE_INVALIDO");
  // evento tras el fin, o dos fines
  assert.equal(detalle(conEventos(r, [...er, { ...er[2], secuencia: 5 }]), 2), "EVENTO_TRAS_FIN");
  assert.equal(detalle(conEventos(t, [...et, { ...et.at(-1), secuencia: et.length + 1 }])), "EVENTO_TRAS_FIN");
  // versión desconocida
  assert.equal(detalle({ cabecera: { ...p.cabecera, versionReglas: 99 }, eventos: p.eventos }), "VERSION_DESCONOCIDA");
  // caché distinta
  assert.equal(detalle(p, 3, p.estado), "OK");
  assert.equal(detalle(p, 3, { ...p.estado, disciplina: { meta: 3, total: 9, nadas: 1 } }), "CACHE_DISTINTA");
  // evento mal formado o que las reglas no aceptarían
  assert.equal(detalle(conEventos(p, [e[0], { ...e[1], tipo: "otro" }])), "EVENTO_NO_VALIDO");
  assert.equal(detalle(conEventos(p, [e[0], { ...e[1], datos: { ...e[1].datos, accion: { tipo: "volar" } } }])), "EVENTO_NO_VALIDO");
  assert.equal(detalle(conEventos(p, [e[0], { ...e[1], datos: { ...e[1].datos, resultado: { tipo: "ACEPTADA_SIN_PUNTOS", codigo: "SUMA", puntuable: false } } }])), "EVENTO_NO_VALIDO");
});

test("NU-13: rechazos sin cierre por tiempo dejan la partida idéntica; aceptadas y finalizadoras", () => {
  const casos: [Partida, unknown, number, string][] = [
    [nueva(), { secuencia: 0, tipo: "sumar" }, T0, "NO_INICIADA"],
    [jugar(iniciada(1), ["sumar"]), { secuencia: 3, tipo: "nada" }, T0 + 10, "PARTIDA_TERMINADA"],
    [iniciada(), { secuencia: 7, tipo: "nada" }, T0 + 1, "SECUENCIA_INVALIDA"],
    [iniciada(), { secuencia: 1, tipo: "volar" }, T0 + 1, "ACCION_DESCONOCIDA"],
    [jugar(iniciada(), ["nada"], T0 + 100), { secuencia: 2, tipo: "nada" }, T0 + 50, "TIEMPO_INVALIDO"],
  ];
  for (const [p, a, t, codigo] of casos) {
    const antes = foto(p);
    const r = aplicar(p, a, t);
    assert.equal(r.tipo, "RECHAZADA");
    assert.equal(r.codigo, codigo);
    assert.equal(r.cierre, undefined);
    assert.equal(r.partida, p);
    assert.deepEqual(p, antes);
    assert.equal(r.vista.secuencia, p.eventos.length);
  }
  // aceptadas: +1 evento; finalizadora: +2 y estado terminal; tipos excluyentes
  const p = iniciada(2);
  const sin = aplicar(p, accion(p, "nada"), T0 + 1);
  const con = aplicar(sin.partida, accion(sin.partida, "sumar"), T0 + 2);
  const fin = aplicar(con.partida, accion(con.partida, "sumar"), T0 + 3);
  assert.deepEqual([sin.tipo, con.tipo, fin.tipo], ["ACEPTADA_SIN_PUNTOS", "ACEPTADA_CON_PUNTOS", "FINALIZADORA"]);
  assert.equal(sin.partida.eventos.length, p.eventos.length + 1);
  assert.equal(con.partida.eventos.length, sin.partida.eventos.length + 1);
  assert.equal(fin.partida.eventos.length, con.partida.eventos.length + 2);
  assert.equal(fin.partida.estado.ciclo, "terminada");
  assert.equal(fin.motivoFin, "completa");
  const rendida = aplicar(p, accion(p, "rendirse"), T0 + 1);
  assert.deepEqual([rendida.tipo, rendida.puntuable, rendida.motivoFin], ["FINALIZADORA", false, "rendida"]);
  for (const r of [sin, con, fin, rendida] as Resultado[]) {
    assert.ok(TIPOS.has(r.tipo));
    assert.equal(r.motivoFin !== undefined, r.tipo === "FINALIZADORA");
    assert.equal(r.puntuable, r.tipo === "ACEPTADA_CON_PUNTOS" || (r.tipo === "FINALIZADORA" && r.codigo === "SUMA"));
  }
});

test("NU-14: rechazo con cierre por tiempo agrega solo el cierre", () => {
  const p = jugar(iniciada(), ["sumar"]);
  const antes = foto(p);
  const t = VENCE + 250;
  const r = aplicar(p, accion(p, "sumar"), t);
  assert.equal(r.tipo, "RECHAZADA");
  assert.equal(r.codigo, "TIEMPO_AGOTADO");
  assert.deepEqual(r.cierre, { secuencia: 3, en: VENCE });
  assert.deepEqual(r.partida.eventos.slice(0, -1), antes.eventos);
  assert.equal(r.partida.eventos.length, antes.eventos.length + 1);
  assert.deepEqual(r.partida.eventos.at(-1), { secuencia: 3, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE });
  assert.ok(!r.partida.eventos.some((e) => e.tipo === "accion" && e.en >= VENCE));
  assert.deepEqual(p, antes);
  assert.deepEqual(r.partida, sincronizar(p, t).partida);
  assert.deepEqual(r.vista, vista(r.partida, t));
  // una segunda acción vuelve al caso de NU-13
  const q = r.partida;
  const foto2 = foto(q);
  const r2 = aplicar(q, accion(q, "sumar"), t + 1);
  assert.equal(r2.codigo, "PARTIDA_TERMINADA");
  assert.equal(r2.cierre, undefined);
  assert.equal(r2.partida, q);
  assert.deepEqual(q, foto2);
});

test("NU-17: cabecera incompleta, huella desconocida y cabecera inmutable", () => {
  const p = jugar(iniciada(), ["sumar"]);
  const { huella, ...sinHuella } = p.cabecera;
  assert.equal(detalle({ cabecera: sinHuella as Cabecera, eventos: p.eventos }), "CABECERA_INVALIDA");
  const { id, ...sinId } = p.cabecera;
  assert.equal(detalle({ cabecera: sinId as Cabecera, eventos: p.eventos }), "CABECERA_INVALIDA");
  assert.equal(detalle({ cabecera: { ...p.cabecera, parametros: undefined as any }, eventos: p.eventos }), "CABECERA_INVALIDA");
  assert.equal(detalle({ cabecera: { ...p.cabecera, huella: { ...huella, algoritmo: "sha-1" } }, eventos: p.eventos }), "VERSION_DESCONOCIDA");
  assert.equal(detalle({ cabecera: { ...p.cabecera, huella: { ...huella, esquema: 2 } }, eventos: p.eventos }), "VERSION_DESCONOCIDA");
  // la cabecera no cambia con ninguna operación
  const original = foto(p.cabecera);
  const q = nueva();
  const c0 = foto(q.cabecera);
  const q1 = iniciar(q, T0);
  const q2 = aplicar(q1, accion(q1, "sumar"), T0 + 1).partida;
  vista(q2, T0 + 2);
  const q3 = sincronizar(q2, VENCE + 1).partida;
  const q4 = aplicar(q3, accion(q3, "nada"), VENCE + 2).partida;
  for (const x of [q1, q2, q3, q4]) assert.deepEqual(x.cabecera, c0);
  assert.deepEqual(p.cabecera, original);
});

test("NU-19: sincronizar, tramo por tramo (V-3 y V-4)", () => {
  // (a) antes del vencimiento, o no iniciada: idéntica y sin cierre
  const p = jugar(iniciada(), ["sumar"]);
  for (const t of [T0, VENCE - 1]) {
    const s = sincronizar(p, t);
    assert.equal(s.partida, p);
    assert.equal(s.cierre, undefined);
  }
  const n = nueva();
  for (const t of [0, T0, VENCE + 1e9]) {
    const s = sincronizar(n, t);
    assert.equal(s.partida, n);
    assert.equal(s.cierre, undefined);
  }
  // (b) al vencer: VENCE − 1 no cambia; VENCE agrega exactamente un cierre
  const b1 = sincronizar(p, VENCE - 1);
  assert.equal(b1.partida, p);
  const b2 = sincronizar(b1.partida, VENCE);
  assert.equal(b2.partida.eventos.length, p.eventos.length + 1);
  assert.deepEqual(b2.cierre, { secuencia: p.eventos.length + 1, en: VENCE });
  assert.deepEqual(b2.partida.eventos.at(-1), { secuencia: p.eventos.length + 1, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE });
  // (c) ya terminada: ninguna llamada posterior cambia nada
  for (const t of [VENCE, VENCE + 1, VENCE + 3_600_000]) {
    const s = sincronizar(b2.partida, t);
    assert.equal(s.partida, b2.partida);
    assert.equal(s.cierre, undefined);
  }
  const porRegla = jugar(iniciada(1), ["sumar"]);
  const s = sincronizar(porRegla, VENCE + 5);
  assert.equal(s.partida, porRegla);
  assert.equal(s.cierre, undefined);
  // (d) el mismo cierre por cualquier camino
  const cierres = [
    sincronizar(p, VENCE).partida.eventos.at(-1),
    sincronizar(p, VENCE + 1).partida.eventos.at(-1),
    sincronizar(p, VENCE + 3_600_000).partida.eventos.at(-1),
    aplicar(p, accion(p, "nada"), VENCE + 7).partida.eventos.at(-1),
  ];
  for (const c of cierres) assert.deepEqual(c, cierres[0]);
});

test("NU-20: propiedad — vista y aplicar coherentes en 1.000 secuencias aleatorias (V-1, V-2, V-5)", () => {
  const r = azar(20261222);
  const tipos = ["sumar", "nada", "nada", "rendirse", "volar"];
  for (let caso = 0; caso < 1000; caso++) {
    let p = nueva(1 + r.entero(6));
    let t = T0 - 50 + r.entero(100);
    for (let paso = 0; paso < 12; paso++) {
      t += r.elegir([0, 1, 7, 300, 2_000, DURACION, 50_000]);
      const op = r.entero(5);
      if (op === 0) { p = iniciar(p, t); continue; }
      // V-1 y V-2
      const antes = foto(p);
      const v = vista(p, t, r.elegir(["publica", "completa"] as const));
      assert.deepEqual(p, antes, "vista modificó la partida");
      const s = sincronizar(p, t);
      assert.deepEqual(sinCierrePendiente(vista(s.partida, t, "completa")), sinCierrePendiente(vista(p, t, "completa")));
      assert.equal(vista(p, t).cierrePendiente, s.cierre !== undefined);
      if (op === 1) { p = s.partida; continue; }
      // V-5
      const sec = r.real() < 0.85 ? p.eventos.length : r.entero(6);
      const res = aplicar(p, { secuencia: sec, tipo: r.elegir(tipos) }, t);
      assert.deepEqual(res.vista, vista(res.partida, t));
      if (res.cierre) assert.deepEqual(res.partida, s.partida);
      if (res.tipo === "RECHAZADA" && !res.cierre) assert.equal(res.partida, p);
      assert.deepEqual(p, antes, "aplicar modificó la partida recibida");
      p = res.partida;
      void v;
    }
    // lo que quedó siempre se puede reconstruir
    const rec = reconstruir(definicion((p.estado.disciplina as any).meta), p.cabecera, p.eventos, p.estado);
    assert.ok(rec.ok, rec.ok ? "" : `caso ${caso}: ${rec.detalle} ${rec.motivo}`);
  }
});

test("NU-21: reconstruir no inventa el cierre; sincronizar después da lo mismo que con la original", () => {
  const p = jugar(iniciada(), ["sumar", "nada"]);
  const r = reconstruir(definicion(), p.cabecera, p.eventos);
  assert.ok(r.ok);
  assert.equal(r.partida.estado.ciclo, "en-curso");
  assert.equal(r.partida.eventos.length, p.eventos.length);
  const t = VENCE + 60_000;
  assert.deepEqual(sincronizar(r.partida, t), sincronizar(p, t));
});

test("NU-22: acción finalizadora y su fin, consecutivos", () => {
  const r = jugar(iniciada(2), ["sumar", "sumar"]);   // inicio, sumar, sumar(FINALIZADORA), fin(completa)
  const e = foto(r.eventos) as any[];
  assert.equal(detalle(r, 2), "OK");
  // (a) Un hueco de secuencia entre la acción finalizadora y su fin da SECUENCIA_ROTA, porque esa
  //     verificación va antes en el orden de §1.4; no llega a la del cierre (enmienda A-7).
  assert.equal(detalle(conEventos(r, [e[0], e[1], e[2], { ...e[3], secuencia: 5 }]), 2), "SECUENCIA_ROTA");
  // (b) fin con otro momento
  assert.equal(detalle(conEventos(r, [e[0], e[1], e[2], { ...e[3], en: e[2].en + 1 }]), 2), "CIERRE_INVALIDO");
  // (c) fin por regla sin acción inmediata antes
  assert.equal(detalle(conEventos(r, [e[0], { ...e[3], secuencia: 2, en: e[0].en }]), 2), "CIERRE_INVALIDO");
  // (d) finalizadora sin fin a continuación, o seguida de otra acción
  assert.equal(detalle(conEventos(r, [e[0], e[1], e[2]]), 2), "CIERRE_FALTANTE");
  const otra = { secuencia: 4, tipo: "accion", datos: { accion: { tipo: "nada" }, resultado: { tipo: "ACEPTADA_SIN_PUNTOS", codigo: "NADA", puntuable: false } }, en: e[2].en };
  assert.equal(detalle(conEventos(r, [e[0], e[1], e[2], otra]), 2), "CIERRE_FALTANTE");
  // (e) fin por regla tras una acción que no finaliza, o con otro motivo
  const p = jugar(iniciada(), ["nada"]);
  const ep = foto(p.eventos) as any[];
  assert.equal(detalle(conEventos(p, [...ep, { secuencia: 3, tipo: "fin", datos: { motivo: "completa" }, en: ep[1].en }])), "MOTIVO_FIN_INCORRECTO");
  assert.equal(detalle(conEventos(r, [e[0], e[1], e[2], { ...e[3], datos: { motivo: "rendida" } }]), 2), "MOTIVO_FIN_INCORRECTO");
  // (f) cierre por tiempo justo después de una finalizadora
  assert.equal(detalle(conEventos(r, [e[0], e[1], e[2], { secuencia: 4, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE }]), 2), "CIERRE_INVALIDO");
});

test("NU-23: validez del contexto y correspondencia con el contexto original", () => {
  const def = definicion();
  const crear = (contexto: string, parametros: Record<string, number>) =>
    nucleo.crearPartida(def, contexto, parametros, "x");
  // crearPartida: contexto desconocido, clave de más o de menos, valor no oficial
  for (const [ctx, par] of [
    ["torneo", { duracionMs: DURACION }],
    ["diaria", { duracionMs: DURACION, extra: 1 }],
    ["diaria", {}],
    ["diaria", { duracionMs: DURACION + 1 }],
  ] as const) {
    const r = crear(ctx, par as any);
    assert.equal(r.ok ? "OK" : r.codigo, "CONTEXTO_INCOHERENTE");
  }
  assert.ok(crear("practica", { duracionMs: DURACION }).ok);
  // reconstruir: lo mismo sobre la cabecera
  const p = jugar(iniciada(), ["sumar"]);
  const con = (c: Partial<Cabecera>) => detalle({ cabecera: { ...p.cabecera, ...c }, eventos: p.eventos });
  assert.equal(con({ contexto: "torneo" }), "CONTEXTO_INCOHERENTE");
  assert.equal(con({ parametros: { duracionMs: DURACION, extra: 1 } }), "CONTEXTO_INCOHERENTE");
  assert.equal(con({ parametros: { duracionMs: DURACION + 1 } }), "CONTEXTO_INCOHERENTE");
  assert.equal(con({ versionPuntuacion: 9 }), "VERSION_DESCONOCIDA");
  // inicio con otra duración
  const e = foto(p.eventos) as any[];
  assert.equal(detalle(conEventos(p, [{ ...e[0], datos: { iniciadaEn: T0, venceEn: T0 + 5 } }, e[1]])), "INICIO_INVALIDO");
  // otra versión de reglas registrada, con sus parámetros oficiales: la huella no coincide
  assert.equal(con({ versionReglas: 2 }), "CONTENIDO_DISTINTO");
  // (1) validez vs (2) correspondencia: practica es válida, pero no es el contexto original
  assert.equal(con({ contexto: "practica" }), "CONTENIDO_DISTINTO");
  // con varias fallas, la primera según el orden de §1.4
  assert.equal(con({ contexto: "torneo", versionPuntuacion: 9 }), "VERSION_DESCONOCIDA");
  assert.equal(con({ contexto: "torneo", versionReglas: 2 }), "CONTEXTO_INCOHERENTE");
});

test("crearPartida: errores de contenido, disciplina desconocida y argumentos", () => {
  const ok = { duracionMs: DURACION };
  const r1 = nucleo.crearPartida({ disciplina: "prueba", contenidoId: "c", contenido: { meta: 0, etiquetas: [] } }, "diaria", ok, "x");
  assert.equal(r1.ok ? "OK" : r1.codigo, "ERROR_CONTENIDO");
  const r2 = nucleo.crearPartida({ disciplina: "prueba", contenidoId: "c", contenido: { meta: 2, etiquetas: ["a", "a"] } }, "diaria", ok, "x");
  assert.equal(r2.ok ? "OK" : r2.codigo, "ERROR_CONTENIDO");
  const r3 = nucleo.crearPartida({ disciplina: "conexiones", contenidoId: "c", contenido: {} }, "diaria", ok, "x");
  assert.equal(r3.ok ? "OK" : r3.codigo, "VERSION_DESCONOCIDA");
  assert.throws(() => nucleo.crearPartida(definicion(), "diaria", ok, ""), TypeError);
  assert.equal(nucleo.crearPartida.length, 4, "firma de la enmienda A-3: (definicion, contexto, parametros, id)");
  assert.throws(() => crearNucleo([disciplinaPrueba, disciplinaPrueba]));
});

test("NU-24: puntos asegurados en la vista, sin fórmulas reales (enmienda A-5)", () => {
  // sin puntuación registrada: el campo existe y vale null (no 0)
  const r0 = nucleoSinPuntuacion.crearPartida(definicion(), "diaria", { duracionMs: DURACION }, "s");
  assert.ok(r0.ok);
  const p0 = nucleoSinPuntuacion.iniciar(r0.partida, T0);
  const v0 = nucleoSinPuntuacion.vista(p0, T0 + 1);
  assert.ok(Object.hasOwn(v0, "puntosAsegurados"));
  assert.equal(v0.puntosAsegurados, null);
  assert.equal(nucleoSinPuntuacion.aplicar(p0, accion(p0, "sumar"), T0 + 1).vista.puntosAsegurados, null);
  // con la puntuación de prueba: vista, resultado de aplicar y partida reconstruida coinciden
  const p = iniciada();
  assert.equal(vista(p, T0).puntosAsegurados, 0);
  const a = aplicar(p, accion(p, "sumar"), T0 + 1);
  const b = aplicar(a.partida, accion(a.partida, "nada"), T0 + 2);
  assert.equal(a.vista.puntosAsegurados, 1);
  assert.equal(b.vista.puntosAsegurados, 1);
  assert.deepEqual(b.vista, vista(b.partida, T0 + 2));
  const rec = reconstruir(definicion(), b.partida.cabecera, b.partida.eventos);
  assert.ok(rec.ok);
  assert.equal(vista(rec.partida, T0 + 3).puntosAsegurados, 1);
  // V-2 también para los puntos: con el cierre pendiente, los puntos son los de la partida sincronizada
  const t = VENCE + 5;
  const pendiente = vista(b.partida, t);
  assert.equal(pendiente.cierrePendiente, true);
  assert.equal(pendiente.puntosAsegurados, vista(sincronizar(b.partida, t).partida, t).puntosAsegurados);
  // fuera de rango o no entero: error de programación
  for (const malo of [-1, 1001, 1.5, NaN]) {
    const n = crearNucleo([disciplinaPrueba], [{ ...puntuacionPrueba, asegurados: () => malo }]);
    const r = n.crearPartida(definicion(), "diaria", { duracionMs: DURACION }, "m");
    assert.ok(r.ok);
    assert.throws(() => n.vista(r.partida, T0), RangeError);
  }
  // una sola fórmula por (disciplina, versión)
  assert.throws(() => crearNucleo([disciplinaPrueba], [puntuacionPrueba, puntuacionPrueba]));
});
