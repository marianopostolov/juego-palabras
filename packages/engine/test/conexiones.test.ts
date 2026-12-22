// E3.3 Conexiones: CX-1 a CX-24 (E2 §5.3 con las enmiendas de docs/e2-enmiendas-e3.3.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularHuella, ESQUEMA_1 } from "../src/contenido/huella/index.ts";
import { crearConexiones } from "../src/disciplinas/conexiones/index.ts";
import type { Partida } from "../src/nucleo/index.ts";
import { azar, foto } from "./ayuda.ts";
import {
  contenidoCX, defCX, GRUPO, hojasDe, id, iniciadaCX, INCORRECTOS, nucleoCX, nuevaCX, ORDEN, PARAMS_CX, T0, tocar,
  tocarTodos, VENCE_CX,
} from "./ayuda-cx.ts";

const { vista, sincronizar, reconstruir, aplicar } = nucleoCX;
const detalle = (r: ReturnType<typeof reconstruir>) => (r.ok ? "OK" : r.detalle);
const rec = (p: Partida) => reconstruir(defCX(), foto(p.cabecera), foto(p.eventos) as any);
const cuatroErrores = (p = iniciadaCX()) => tocarTodos(p, INCORRECTOS.slice(0, 4).flat()).partida;

/** Cinco conjuntos incorrectos distintos que no usan palabras del grupo `evitar`. */
const malosSin = (evitar: number) => {
  const [A, B, C] = [1, 2, 3, 4].filter((n) => n !== evitar).map(GRUPO);
  return [0, 1, 2, 3].map((k) => [A[k], A[(k + 1) % 4], B[k], C[(k + 2) % 4]]).concat([[A[0], A[2], B[1], C[3]]]);
};

/** Lo que la vista pública nunca puede contener (C-5): solo grilla, resueltos, errores y selección. */
function sinFiltraciones(p: Partida, t: number) {
  const v = vista(p, t, "publica") as any;
  assert.deepEqual(Object.keys(v.tablero).sort(), ["errores", "erroresRestantes", "grilla", "resueltos", "seleccion"]);
  for (const c of v.tablero.grilla) assert.deepEqual(Object.keys(c).sort(), ["id", "seleccionada", "texto"]);
  for (const g of v.tablero.resueltos) assert.deepEqual(Object.keys(g).sort(), ["nivel", "palabras"]);
  // ningún id de la grilla aparece en un grupo resuelto, y los resueltos son grupos completos
  const enResueltos = new Set(v.tablero.resueltos.flatMap((g: any) => g.palabras.map((w: any) => w.id)));
  for (const c of v.tablero.grilla) assert.ok(!enResueltos.has(c.id));
  return { v };
}

test("CX-1: resolver los 4 grupos en cualquier orden; el último es finalizadora completa", () => {
  for (const orden of [[1, 2, 3, 4], [4, 3, 2, 1], [3, 1, 4, 2]]) {
    let p = iniciadaCX();
    orden.forEach((n, i) => {
      const { partida, ultimo } = tocarTodos(p, GRUPO(n));
      if (i < 3) {
        assert.deepEqual([ultimo.tipo, ultimo.codigo, ultimo.puntuable], ["ACEPTADA_CON_PUNTOS", "GRUPO_RESUELTO", true]);
      } else {
        assert.deepEqual([ultimo.tipo, ultimo.codigo, ultimo.motivoFin, ultimo.puntuable], ["FINALIZADORA", "GRUPO_RESUELTO", "completa", true]);
        const [acc, fin] = partida.eventos.slice(-2);
        assert.equal(fin.tipo, "fin");
        assert.equal(fin.secuencia, acc.secuencia + 1);
        assert.equal(fin.en, acc.en);
      }
      p = partida;
    });
    assert.deepEqual(vista(p, T0 + 50_000).tablero.resueltos.map((g: any) => g.nivel), orden);
  }
});

test("CX-2: un error desmarca todas y suma uno", () => {
  const { partida, ultimo } = tocarTodos(iniciadaCX(), INCORRECTOS[0]);
  assert.deepEqual([ultimo.tipo, ultimo.codigo, ultimo.puntuable], ["ACEPTADA_SIN_PUNTOS", "GRUPO_INCORRECTO", false]);
  const t = vista(partida, T0 + 1000).tablero;
  assert.equal(t.errores, 1);
  assert.equal(t.erroresRestantes, 3);
  assert.deepEqual(t.seleccion, []);
  assert.equal(t.grilla.filter((c: any) => c.seleccionada).length, 0);
});

test("CX-3: tras el 4.º error la partida sigue; el 5.º la termina sin-vidas (P-4)", () => {
  const p = cuatroErrores();
  assert.equal(p.estado.ciclo, "en-curso");
  assert.equal(vista(p, T0 + 1000).tablero.erroresRestantes, 0);
  const { partida, ultimo } = tocarTodos(p, INCORRECTOS[4]);
  assert.deepEqual([ultimo.tipo, ultimo.codigo, ultimo.motivoFin, ultimo.puntuable], ["FINALIZADORA", "GRUPO_INCORRECTO", "sin-vidas", false]);
  assert.equal(partida.estado.ciclo, "terminada");
});

test("CX-4: desmarcar antes de la 4.ª; tocar la misma palabra 4 veces nunca confirma", () => {
  const a = GRUPO(1)[0];
  const r = tocarTodos(iniciadaCX(), [a, a, a, a]);
  assert.deepEqual(r.partida.eventos.slice(1).map((e: any) => e.datos.resultado.codigo), ["SELECCIONADA", "DESMARCADA", "SELECCIONADA", "DESMARCADA"]);
  assert.deepEqual(vista(r.partida, T0 + 1000).tablero.seleccion, []);
  // marcar 3, desmarcar 1, marcar otra: sigue con 3 y no confirma
  const g = GRUPO(1);
  const q = tocarTodos(iniciadaCX(), [g[0], g[1], g[2], g[1], GRUPO(2)[0]]).partida;
  assert.deepEqual(vista(q, T0 + 1000).tablero.seleccion, [g[0], g[2], GRUPO(2)[0]]);
  assert.equal(q.estado.ciclo, "en-curso");
});

test("CX-5: YA_RESUELTA, sin cambios", () => {
  const p = tocarTodos(iniciadaCX(), GRUPO(2)).partida;
  const antes = foto(p);
  const r = tocar(p, GRUPO(2)[1], T0 + 1000);
  assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "YA_RESUELTA"]);
  assert.deepEqual(foto(r.partida), antes);
});

test("CX-6: repetir un grupo fallado: GRUPO_REPETIDO sin error, quedan 3 marcadas (P-3)", () => {
  const mal = INCORRECTOS[0];
  let p = tocarTodos(iniciadaCX(), mal).partida;
  // el mismo conjunto, en otro orden
  const otroOrden = [mal[3], mal[1], mal[0]];
  p = tocarTodos(p, otroOrden).partida;
  const antes = foto(p);
  const r = tocar(p, mal[2], T0 + 5000);
  assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "GRUPO_REPETIDO"]);
  assert.deepEqual(foto(r.partida), antes);
  assert.equal(vista(r.partida, T0 + 5000).tablero.seleccion.length, 3);
  assert.equal(vista(r.partida, T0 + 5000).tablero.errores, 1);
  // también después de resolver otro grupo (el fallado no usa palabras del grupo 4)
  const fallado = malosSin(4)[0];
  const q = tocarTodos(tocarTodos(tocarTodos(iniciadaCX(), fallado).partida, GRUPO(4)).partida, fallado.slice(0, 3)).partida;
  const r2 = tocar(q, fallado[3], q.eventos.at(-1)!.en + 1);
  assert.deepEqual([r2.tipo, r2.codigo], ["RECHAZADA", "GRUPO_REPETIDO"]);
  assert.equal(vista(q, T0 + 9000).tablero.errores, 1);
});

test("CX-7: la 4.ª selección en venceEn − 1 se aplica; en venceEn es TIEMPO_AGOTADO", () => {
  const p = tocarTodos(iniciadaCX(), GRUPO(1).slice(0, 3)).partida;
  assert.equal(tocar(p, GRUPO(1)[3], VENCE_CX - 1).codigo, "GRUPO_RESUELTO");
  const r = tocar(p, GRUPO(1)[3], VENCE_CX);
  assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "TIEMPO_AGOTADO"]);
  assert.equal(r.partida.eventos.length, p.eventos.length + 1);
  assert.deepEqual(r.partida.eventos.at(-1), { secuencia: p.eventos.length + 1, tipo: "fin", datos: { motivo: "tiempo" }, en: VENCE_CX });
});

test("CX-8: doble toque con la misma secuencia: se aplica uno", () => {
  const p = iniciadaCX();
  const a = { secuencia: p.eventos.length, palabraId: GRUPO(1)[0] };
  const r1 = aplicar(p, a, T0 + 1);
  const r2 = aplicar(r1.partida, a, T0 + 2);
  assert.equal(r1.codigo, "SELECCIONADA");
  assert.deepEqual([r2.tipo, r2.codigo], ["RECHAZADA", "SECUENCIA_INVALIDA"]);
  assert.deepEqual(foto(r2.partida), foto(r1.partida));
});

test("CX-9: al terminar sin completar no se revelan grupos pendientes (P-5)", () => {
  const conUno = tocarTodos(iniciadaCX(), GRUPO(3)).partida;
  const sinVidas = tocarTodos(conUno, malosSin(3).flat()).partida;
  assert.equal(sinVidas.estado.motivoFin, "sin-vidas");
  const porTiempo = sincronizar(conUno, VENCE_CX + 10).partida;
  for (const p of [sinVidas, porTiempo]) {
    const { v } = sinFiltraciones(p, VENCE_CX + 20);
    assert.deepEqual(v.tablero.resueltos.map((g: any) => g.nivel), [3]);
    assert.ok(Object.hasOwn(vista(p, VENCE_CX + 20, "completa").tablero, "pendientes"));
  }
});

test("CX-10: la grilla sigue ordenGrilla y conserva el orden al sacar las resueltas (P-6)", () => {
  const a = vista(iniciadaCX(), T0).tablero.grilla.map((c: any) => c.id);
  const b = vista(nucleoCX.iniciar(nuevaCX("diaria", defCX()), T0 + 7), T0 + 7).tablero.grilla.map((c: any) => c.id);
  assert.deepEqual(a, ORDEN);
  assert.deepEqual(b, ORDEN);
  const otro = [...ORDEN].reverse();
  const c = vista(nucleoCX.iniciar(nuevaCX("diaria", defCX(contenidoCX({ ordenGrilla: otro }))), T0), T0).tablero.grilla.map((x: any) => x.id);
  assert.deepEqual(c, otro);
  const p = tocarTodos(iniciadaCX(), GRUPO(2)).partida;
  assert.deepEqual(vista(p, T0 + 1000).tablero.grilla.map((x: any) => x.id), ORDEN.filter((x) => !GRUPO(2).includes(x)));
});

test("CX-11: contenido inválido da ERROR_CONTENIDO", () => {
  const base = contenidoCX();
  const casos: [string, any][] = [
    ["15 palabras", { ...base, palabras: base.palabras.slice(1) }],
    ["17 palabras", { ...base, palabras: [...base.palabras, { id: "extra", texto: "EXTRA" }] }],
    ["3 grupos", { ...base, grupos: base.grupos.slice(1) }],
    ["5 grupos", { ...base, grupos: [...base.grupos, { nivel: 5, ids: [] }] }],
    ["grupo de 3", { ...base, grupos: base.grupos.map((g, i) => (i === 0 ? { ...g, ids: g.ids.slice(1) } : g)) }],
    ["nivel repetido", { ...base, grupos: base.grupos.map((g, i) => (i === 0 ? { ...g, nivel: 2 } : g)) }],
    ["nivel 0", { ...base, grupos: base.grupos.map((g, i) => (i === 0 ? { ...g, nivel: 0 } : g)) }],
    ["id en dos grupos", { ...base, grupos: base.grupos.map((g, i) => (i === 1 ? { ...g, ids: [base.grupos[0].ids[0], ...g.ids.slice(1)] } : g)) }],
    ["textos iguales tras normalizar", { ...base, palabras: base.palabras.map((p, i) => (i === 1 ? { ...p, texto: "Rójo" } : p)) }],
    ["texto vacío", { ...base, palabras: base.palabras.map((p, i) => (i === 1 ? { ...p, texto: "" } : p)) }],
    ["espacios en los bordes", { ...base, palabras: base.palabras.map((p, i) => (i === 1 ? { ...p, texto: " AZUL" } : p)) }],
    ["id repetido", { ...base, palabras: base.palabras.map((p, i) => (i === 1 ? { ...p, id: base.palabras[0].id } : p)) }],
    ["ordenGrilla incompleto", { ...base, ordenGrilla: base.ordenGrilla.slice(1) }],
    ["ordenGrilla con un id ajeno", { ...base, ordenGrilla: [...base.ordenGrilla.slice(1), "otro"] }],
    ["no es objeto", null],
  ];
  for (const [nombre, c] of casos) {
    const r = nucleoCX.crearPartida(defCX(c), "diaria", PARAMS_CX, "p");
    assert.equal(r.ok, false, nombre);
    if (!r.ok) assert.equal(r.codigo, "ERROR_CONTENIDO", nombre);
  }
});

test("CX-12: el último grupo no se resuelve solo (P-7)", () => {
  const p = tocarTodos(iniciadaCX(), [...GRUPO(1), ...GRUPO(2), ...GRUPO(3)]).partida;
  assert.equal(p.estado.ciclo, "en-curso");
  assert.equal(vista(p, T0 + 1000).tablero.grilla.length, 4);
  const q = tocarTodos(p, GRUPO(4).slice(0, 3)).partida;
  assert.equal(q.estado.ciclo, "en-curso");
  assert.equal(tocarTodos(q, [GRUPO(4)[3]]).ultimo.motivoFin, "completa");
});

test("CX-13: clasificación de la fila de Conexiones (§1.5, C-4)", () => {
  const p = iniciadaCX();
  const casos: [unknown, string, string][] = [
    [{ otro: 1 }, "RECHAZADA", "ACCION_INVALIDA"],
    [{ palabraId: "nadie" }, "RECHAZADA", "PALABRA_INVALIDA"],
    [{ palabraId: GRUPO(1)[0] }, "ACEPTADA_SIN_PUNTOS", "SELECCIONADA"],
  ];
  for (const [a, tipo, codigo] of casos) {
    const r = aplicar(p, { secuencia: p.eventos.length, ...(a as object) }, T0 + 1);
    assert.deepEqual([r.tipo, r.codigo], [tipo, codigo]);
  }
  const uno = tocarTodos(p, [GRUPO(1)[0]]).partida;
  assert.deepEqual([tocar(uno, GRUPO(1)[0], T0 + 100).tipo, tocar(uno, GRUPO(1)[0], T0 + 100).codigo], ["ACEPTADA_SIN_PUNTOS", "DESMARCADA"]);
  assert.equal(tocarTodos(p, INCORRECTOS[0]).ultimo.tipo, "ACEPTADA_SIN_PUNTOS");
  assert.equal(tocarTodos(p, GRUPO(1)).ultimo.tipo, "ACEPTADA_CON_PUNTOS");
  assert.equal(tocar(tocarTodos(p, GRUPO(1)).partida, GRUPO(1)[0], T0 + 2000).codigo, "YA_RESUELTA");
  assert.equal(tocar(tocarTodos(tocarTodos(p, INCORRECTOS[0]).partida, INCORRECTOS[0].slice(0, 3)).partida, INCORRECTOS[0][3], T0 + 3000).codigo, "GRUPO_REPETIDO");
});

test("CX-14: replay y coherencia específica", () => {
  const completa = tocarTodos(iniciadaCX(), [...GRUPO(1), ...malosSin(1)[0], ...GRUPO(2), ...GRUPO(3), ...GRUPO(4)]).partida;
  const sinVidas = tocarTodos(cuatroErrores(), INCORRECTOS[4]).partida;
  const porTiempo = sincronizar(tocarTodos(iniciadaCX(), [...GRUPO(1), GRUPO(2)[0]]).partida, VENCE_CX + 1).partida;
  const enCurso = tocarTodos(iniciadaCX(), [...GRUPO(2), GRUPO(1)[0], GRUPO(1)[1]]).partida;
  assert.equal(completa.estado.motivoFin, "completa");
  for (const p of [completa, sinVidas, porTiempo, enCurso]) {
    const r = rec(p);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle}: ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    assert.deepEqual(vista(r.partida, T0 + 80_000, "completa"), vista(p, T0 + 80_000, "completa"));
  }
  const d = (eventos: unknown[], cabecera: unknown = enCurso.cabecera) => detalle(reconstruir(defCX(), cabecera as any, eventos as any));
  // un "GRUPO_RESUELTO" registrado sobre un conjunto que no es grupo
  const falso = foto(tocarTodos(iniciadaCX(), INCORRECTOS[0]).partida.eventos) as any[];
  falso.at(-1).datos.resultado = { tipo: "ACEPTADA_CON_PUNTOS", codigo: "GRUPO_RESUELTO", puntuable: true };
  assert.equal(d(falso), "EVENTO_NO_VALIDO");
  // un toque a una palabra resuelta, insertado
  const ev = foto(enCurso.eventos) as any[];
  const insertado = [...ev, { secuencia: ev.length + 1, tipo: "accion", en: ev.at(-1).en + 1, datos: { accion: { palabraId: GRUPO(2)[0] }, resultado: { tipo: "ACEPTADA_SIN_PUNTOS", codigo: "SELECCIONADA", puntuable: false } } }];
  assert.equal(d(insertado), "EVENTO_NO_VALIDO");
  // sin-vidas después de 4 errores
  const cuatro = cuatroErrores();
  const fe = foto(cuatro.eventos) as any[];
  assert.equal(d([...fe, { secuencia: fe.length + 1, tipo: "fin", en: fe.at(-1).en, datos: { motivo: "sin-vidas" } }], cuatro.cabecera), "MOTIVO_FIN_INCORRECTO");
  // falta el fin del 5.º error y del último grupo
  assert.equal(d(foto(sinVidas.eventos).slice(0, -1), sinVidas.cabecera), "CIERRE_FALTANTE");
  assert.equal(d(foto(completa.eventos).slice(0, -1), completa.cabecera), "CIERRE_FALTANTE");
  // erroresPermitidos no oficial
  for (const e of [3, 5]) assert.equal(d(ev, { ...enCurso.cabecera, parametros: { ...PARAMS_CX, erroresPermitidos: e } }), "CONTEXTO_INCOHERENTE");
  // caché alterada
  const alterada = foto(enCurso.estado) as any; alterada.disciplina.errores = 2;
  assert.equal(detalle(reconstruir(defCX(), enCurso.cabecera, enCurso.eventos, alterada)), "CACHE_DISTINTA");
});

test("CX-15: campos de la huella (enmienda C-3)", () => {
  const h = (contenido: unknown) =>
    calcularHuella({ contexto: "diaria", disciplina: "conexiones", versionReglas: 1, parametros: PARAMS_CX, contenido }, ESQUEMA_1.conexiones).valor;
  const base = contenidoCX();
  const valor = h(base);
  assert.equal(nuevaCX().cabecera.huella.valor, valor);
  // pasar una palabra de grupo (intercambio entre dos grupos)
  const g = base.grupos.map((x) => ({ ...x, ids: [...x.ids] }));
  [g[0].ids[0], g[1].ids[0]] = [g[1].ids[0], g[0].ids[0]];
  assert.notEqual(h({ ...base, grupos: g }), valor);
  assert.notEqual(h({ ...base, grupos: base.grupos.map((x) => ({ ...x, nivel: x.nivel === 1 ? 2 : x.nivel === 2 ? 1 : x.nivel })) }), valor);
  assert.notEqual(h({ ...base, palabras: base.palabras.map((p, i) => (i === 0 ? { ...p, texto: "Rojo" } : p)) }), valor);
  assert.notEqual(h({ ...base, ordenGrilla: [...base.ordenGrilla].reverse() }), valor);
  // los ids de un grupo y los grupos en otro orden: misma huella
  assert.equal(h({ ...base, grupos: [...base.grupos].reverse().map((x) => ({ ...x, ids: [...x.ids].reverse() })) }), valor);
  assert.equal(h({ ...base, palabras: [...base.palabras].reverse() }), valor);
  // un campo fuera del esquema (categoría) da ERROR_CONTENIDO
  const conCategoria = { ...base, grupos: base.grupos.map((x) => ({ ...x, categoria: "Colores" })) };
  const r = nucleoCX.crearPartida(defCX(conCategoria), "diaria", PARAMS_CX, "p");
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.codigo, "ERROR_CONTENIDO");
});

test("CX-16: propiedades con semilla (500 partidas)", () => {
  const rnd = azar(20261223);
  const todos = ORDEN;
  const finales: Record<string, number> = {};
  for (let k = 0; k < 500; k++) {
    let p = iniciadaCX();
    let t = T0;
    let errores = 0;
    // sesgo: a veces completa un grupo real para que haya partidas completas
    const niveles = [1, 2, 3, 4];
    for (let i = 3; i > 0; i--) { const j = rnd.entero(i + 1); [niveles[i], niveles[j]] = [niveles[j], niveles[i]]; }
    const plan = rnd.real() < 0.35 ? niveles.flatMap((n) => GRUPO(n)) : [];
    const pasos = 5 + rnd.entero(60);
    for (let paso = 0; paso < pasos; paso++) {
      t += 1 + rnd.entero(rnd.real() < 0.03 ? 40_000 : 2_500);
      const x = rnd.real();
      const accion = plan.length && x < 0.8 ? { palabraId: plan.shift() } : x < 0.93 ? { palabraId: rnd.elegir(todos) } : rnd.elegir([{ palabraId: "nadie" }, { otro: 1 }, { palabraId: 3 }]);
      const antes = foto(p);
      const r = aplicar(p, { secuencia: p.eventos.length, ...accion }, t);
      assert.deepEqual(r.vista, vista(r.partida, t, "publica")); // V-5
      const f = foto(r.partida); vista(r.partida, t + 1); assert.deepEqual(foto(r.partida), f); // V-1
      if (r.tipo === "RECHAZADA" && r.cierre === undefined) assert.deepEqual(foto(r.partida), antes);
      p = r.partida;
      const tab = vista(p, t).tablero as any;
      assert.ok(tab.errores >= errores);
      errores = tab.errores;
      assert.ok(tab.seleccion.length <= 3);
      for (const g of tab.resueltos) assert.deepEqual([...g.palabras.map((w: any) => w.id)].sort(), [...GRUPO(g.nivel)].sort());
      if (p.estado.motivoFin !== "completa") sinFiltraciones(p, t);
      const v1 = vista(p, t + 30_000), v2 = vista(sincronizar(p, t + 30_000).partida, t + 30_000); // V-2
      assert.deepEqual({ ...v1, cierrePendiente: false }, v2);
      if (p.estado.ciclo === "terminada") break;
    }
    const r = rec(p);
    assert.ok(r.ok, r.ok ? "" : `${r.detalle} ${r.motivo}`);
    assert.deepEqual(r.partida.estado, p.estado);
    const fin = p.estado.motivoFin ?? "en-curso";
    finales[fin] = (finales[fin] ?? 0) + 1;
  }
  for (const m of ["completa", "sin-vidas", "tiempo", "en-curso"]) assert.ok((finales[m] ?? 0) >= 10, `${m}: ${finales[m] ?? 0}`);
});

test("CX-17: acción mal formada: ACCION_INVALIDA sin cambios", () => {
  const p = iniciadaCX();
  for (const a of [{}, { palabraId: 3 }, { palabraId: null }, { palabraId: [GRUPO(1)[0]] }, { palabraId: GRUPO(1)[0], extra: 1 }, { palabra: "rojo" }]) {
    const r = aplicar(p, { secuencia: p.eventos.length, ...a }, T0 + 1);
    assert.deepEqual([r.tipo, r.codigo], ["RECHAZADA", "ACCION_INVALIDA"], JSON.stringify(a));
    assert.deepEqual(foto(r.partida), foto(p));
  }
});

test("CX-18: secuencias inválidas: antes de iniciar, después de terminar, reloj que retrocede", () => {
  assert.equal(tocar(nuevaCX(), GRUPO(1)[0], T0).codigo, "NO_INICIADA");
  const fin = tocarTodos(cuatroErrores(), INCORRECTOS[4]).partida;
  assert.equal(tocar(fin, GRUPO(1)[0], fin.eventos.at(-1)!.en + 1).codigo, "PARTIDA_TERMINADA");
  const p = tocarTodos(iniciadaCX(), [GRUPO(1)[0]]).partida;
  assert.equal(tocar(p, GRUPO(1)[1], T0).codigo, "TIEMPO_INVALIDO");
});

test("CX-19: práctica igual que diaria, con otra huella y la misma visibilidad (DC-5)", () => {
  const juego = [...GRUPO(1), ...malosSin(1)[0]];
  const d = tocarTodos(iniciadaCX("diaria"), juego).partida;
  const pr = tocarTodos(iniciadaCX("practica"), juego).partida;
  assert.notEqual(d.cabecera.huella.valor, pr.cabecera.huella.valor);
  assert.deepEqual(d.estado, pr.estado);
  const fd = sincronizar(d, VENCE_CX).partida, fp = sincronizar(pr, VENCE_CX).partida;
  assert.deepEqual(vista(fd, VENCE_CX), vista(fp, VENCE_CX));
  sinFiltraciones(fp, VENCE_CX);
});

test("CX-20: la vista pública no filtra grupos pendientes; la completa sí los trae", () => {
  const p = tocarTodos(iniciadaCX(), [...GRUPO(4), GRUPO(1)[0], GRUPO(1)[1]]).partida;
  const { v } = sinFiltraciones(p, T0 + 1000);
  assert.deepEqual(v.tablero.resueltos.map((g: any) => g.nivel), [4]);
  const c = vista(p, T0 + 1000, "completa").tablero as any;
  assert.deepEqual(c.pendientes.map((g: any) => g.nivel), [1, 2, 3]);
  assert.deepEqual(c.pendientes[0].ids, [...GRUPO(1)].sort());
});

test("CX-21: los textos se muestran como vienen; NFD y NFC dan la misma huella", () => {
  const con = (texto: string) => {
    const c = contenidoCX();
    c.palabras = c.palabras.map((p) => (p.id === "pez" ? { ...p, texto } : p));
    return c;
  };
  const a = nuevaCX("diaria", defCX(con("PÉZ")));
  const b = nuevaCX("diaria", defCX(con("PE\u0301Z")));
  assert.equal(a.cabecera.huella.valor, b.cabecera.huella.valor);
  const t = vista(nucleoCX.iniciar(a, T0), T0).tablero.grilla.find((x: any) => x.id === "pez");
  assert.equal(t.texto, "PÉZ");
});

test("CX-22: con 3 marcadas, la vista no revela si comparten grupo", () => {
  const mismo = tocarTodos(iniciadaCX(), GRUPO(1).slice(0, 3)).partida;
  const mezcla = tocarTodos(iniciadaCX(), [GRUPO(1)[0], GRUPO(2)[0], GRUPO(3)[0]]).partida;
  const forma = (p: Partida) => {
    const t = vista(p, T0 + 1000).tablero as any;
    return { claves: Object.keys(t).sort(), errores: t.errores, restantes: t.erroresRestantes, marcadas: t.seleccion.length, grilla: t.grilla.length };
  };
  assert.deepEqual(forma(mismo), forma(mezcla));
});

test("CX-23: errores y fallidos se conservan al resolver; un fallido con una palabra resuelta no se puede volver a formar", () => {
  const mal = INCORRECTOS[0]; // tiene una palabra de cada grupo
  let p = tocarTodos(iniciadaCX(), mal).partida;
  p = tocarTodos(p, GRUPO(1)).partida;
  assert.equal(vista(p, T0 + 1000).tablero.errores, 1);
  const deGrupo1 = mal.find((x) => GRUPO(1).includes(x))!;
  assert.equal(tocar(p, deGrupo1, T0 + 9000).codigo, "YA_RESUELTA");
});

test("CX-24: una combinación alternativa plausible es GRUPO_INCORRECTO; solo resuelven los 4 declarados (C-7)", () => {
  // Comportamiento técnico, no una demostración de unicidad semántica.
  // ORO y MERCURIO "parecen" metales; con ESPADA y COPA (objetos de metal) se arma una alternativa plausible.
  const alternativa = [id("ORO"), id("MERCURIO"), id("ESPADA"), id("COPA")];
  const r = tocarTodos(iniciadaCX(), alternativa).ultimo;
  assert.deepEqual([r.tipo, r.codigo], ["ACEPTADA_SIN_PUNTOS", "GRUPO_INCORRECTO"]);
  // de las 1820 combinaciones de 4 sobre 16, exactamente 4 resuelven, y son los grupos declarados
  const reglas = crearConexiones();
  const inicial = reglas.estadoInicial(contenidoCX(), PARAMS_CX, 1);
  const ctx = { parametros: PARAMS_CX, versionReglas: 1, contexto: "diaria", en: T0 };
  const resuelven: string[] = [];
  let total = 0;
  for (let a = 0; a < 16; a++) for (let b = a + 1; b < 16; b++) for (let c = b + 1; c < 16; c++) for (let d = c + 1; d < 16; d++) {
    total++;
    let e = inicial;
    let ultimo: any;
    for (const x of [ORDEN[a], ORDEN[b], ORDEN[c], ORDEN[d]]) {
      ultimo = reglas.evaluar(e, { palabraId: x }, ctx);
      if (!("rechazo" in ultimo)) e = ultimo.estado;
    }
    if (ultimo.codigo === "GRUPO_RESUELTO") resuelven.push([ORDEN[a], ORDEN[b], ORDEN[c], ORDEN[d]].sort().join(","));
  }
  assert.equal(total, 1820);
  assert.deepEqual(resuelven.sort(), [1, 2, 3, 4].map((n) => [...GRUPO(n)].sort().join(",")).sort());
});
