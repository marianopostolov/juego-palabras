// Núcleo genérico del motor (E2 §1.4, §1.5, §4). Funciones puras: no leen el reloj ni guardan
// nada (R-1). `crearNucleo` recibe las disciplinas para no importarlas (dependencias §1.2) y
// devuelve las operaciones del contrato con sus firmas de E2.

import { calcularHuella, ErrorContenido, ESQUEMA_ACTUAL, huellaConocida } from "../contenido/huella/index.ts";
import { CONTEXTOS, MOTIVO_TIEMPO, RECHAZOS, type Inconsistencia } from "./codigos.ts";
import { igualesJson } from "./igualdad.ts";
import type {
  Cabecera, Cierre, Definicion, Estado, Evento, Parametros, Partida, ReglasDisciplina, Resultado,
  ReglasPuntuacion, ResultadoRegistrado, TipoResultado, Visibilidad, Vista,
} from "./tipos.ts";

export type ResultadoCreacion =
  | { readonly ok: true; readonly partida: Partida }
  | { readonly ok: false; readonly codigo: "ERROR_CONTENIDO" | "CONTEXTO_INCOHERENTE" | "VERSION_DESCONOCIDA"; readonly motivo: string };

export type ResultadoReconstruccion =
  | { readonly ok: true; readonly partida: Partida }
  | { readonly ok: false; readonly codigo: "ESTADO_INCONSISTENTE"; readonly detalle: Inconsistencia; readonly motivo: string; readonly indice?: number };

export interface Sincronizacion {
  readonly partida: Partida;
  readonly cierre?: Cierre;
}

export interface Nucleo {
  crearPartida(definicion: Definicion, contexto: string, parametros: Parametros, id: string): ResultadoCreacion;
  iniciar(partida: Partida, ahora: number): Partida;
  sincronizar(partida: Partida, ahora: number): Sincronizacion;
  aplicar(partida: Partida, accion: unknown, ahora: number): Resultado;
  vista(partida: Partida, ahora: number, visibilidad?: Visibilidad): Vista;
  reconstruir(definicion: Definicion, cabecera: Cabecera, eventos: readonly Evento[], estadoGuardado?: Estado): ResultadoReconstruccion;
}

/** Copia JSON: lo que guarda la partida es siempre JSON puro y no comparte referencias. */
const json = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const esEntero = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);

function exigirMomento(ahora: unknown): asserts ahora is number {
  if (!esEntero(ahora)) throw new TypeError("`ahora` debe ser un entero de milisegundos UTC");
}

function tipoDe(puntuable: boolean, finaliza: string | null): Exclude<TipoResultado, "RECHAZADA"> {
  return finaliza !== null ? "FINALIZADORA" : puntuable ? "ACEPTADA_CON_PUNTOS" : "ACEPTADA_SIN_PUNTOS";
}

/** ¿Son `parametros` exactamente los oficiales? Mismas claves y mismos valores. */
function sonOficiales(parametros: unknown, oficiales: Parametros | null): boolean {
  if (!oficiales || !esObjeto(parametros)) return false;
  const k1 = Object.keys(parametros);
  const k2 = Object.keys(oficiales);
  return k1.length === k2.length && k2.every((k) => Object.hasOwn(parametros, k) && parametros[k] === oficiales[k]);
}

/**
 * `puntuaciones`: fórmulas registradas por (disciplina, versionPuntuacion). Hasta E3.6b no hay
 * ninguna para las disciplinas reales, y su vista muestra `puntosAsegurados: null` (E2, enmienda A-5).
 */
export function crearNucleo(disciplinas: readonly ReglasDisciplina<any>[], puntuaciones: readonly ReglasPuntuacion[] = []): Nucleo {
  const registro = new Map<string, ReglasDisciplina<any>>();
  for (const d of disciplinas) {
    if (registro.has(d.nombre)) throw new Error(`disciplina registrada dos veces: ${d.nombre}`);
    if (!d.versiones[d.versionReglasActual]) throw new Error(`${d.nombre}: falta la versión de reglas actual`);
    if (!d.huella[ESQUEMA_ACTUAL]) throw new Error(`${d.nombre}: falta el descriptor de huella del esquema actual`);
    registro.set(d.nombre, d);
  }
  const reglasDe = (p: Partida) => registro.get(p.cabecera.disciplina)!;
  const formulas = new Map<string, ReglasPuntuacion>();
  for (const f of puntuaciones) {
    const clave = `${f.disciplina}@${f.version}`;
    if (formulas.has(clave)) throw new Error(`puntuación registrada dos veces: ${clave}`);
    formulas.set(clave, f);
  }
  /** Puntos asegurados, o null si la versión de puntuación no tiene fórmula. */
  function puntosDe(p: Partida): number | null {
    const f = formulas.get(`${p.cabecera.disciplina}@${p.cabecera.versionPuntuacion}`);
    if (!f) return null;
    const puntos = f.asegurados(p.cabecera, p.eventos);
    if (!Number.isSafeInteger(puntos) || puntos < 0 || puntos > 1000) {
      throw new RangeError(`puntuación ${f.disciplina}@${f.version}: se esperaba un entero entre 0 y 1000 y dio ${puntos}`);
    }
    return puntos;
  }

  const contextoValido = (reglas: ReglasDisciplina<any>, versionReglas: number, contexto: unknown, parametros: unknown) =>
    typeof contexto === "string" && (CONTEXTOS as readonly string[]).includes(contexto)
    && sonOficiales(parametros, reglas.versiones[versionReglas].parametrosOficiales(contexto));

  // ---- crearPartida ---------------------------------------------------------------------
  function crearPartida(definicion: Definicion, contexto: string, parametros: Parametros, id: string): ResultadoCreacion {
    if (typeof id !== "string" || id === "") throw new TypeError("`id` debe ser una cadena no vacía");
    if (!esObjeto(definicion) || typeof definicion.disciplina !== "string") {
      return { ok: false, codigo: "ERROR_CONTENIDO", motivo: "definición sin disciplina" };
    }
    const reglas = registro.get(definicion.disciplina);
    if (!reglas) return { ok: false, codigo: "VERSION_DESCONOCIDA", motivo: `disciplina desconocida: ${definicion.disciplina}` };
    const versionReglas = reglas.versionReglasActual;
    if (!contextoValido(reglas, versionReglas, contexto, parametros)) {
      return { ok: false, codigo: "CONTEXTO_INCOHERENTE", motivo: "contexto desconocido o parámetros no oficiales" };
    }
    if (typeof definicion.contenidoId !== "string" || definicion.contenidoId === "") {
      return { ok: false, codigo: "ERROR_CONTENIDO", motivo: "definición sin contenidoId" };
    }
    const problema = reglas.verificarContenido(definicion.contenido);
    if (problema !== null) return { ok: false, codigo: "ERROR_CONTENIDO", motivo: problema };
    let huella;
    try {
      huella = calcularHuella(
        { contexto, disciplina: reglas.nombre, versionReglas, parametros, contenido: definicion.contenido },
        reglas.huella[ESQUEMA_ACTUAL],
      );
    } catch (e) {
      if (e instanceof ErrorContenido) return { ok: false, codigo: "ERROR_CONTENIDO", motivo: e.message };
      throw e;
    }
    const cabecera: Cabecera = {
      id, disciplina: reglas.nombre, contexto, contenidoId: definicion.contenidoId, huella,
      versionReglas, versionPuntuacion: reglas.versionPuntuacionActual, parametros: { ...parametros },
    };
    const estado: Estado = {
      ciclo: "no-iniciada", iniciadaEn: null, venceEn: null, motivoFin: null,
      disciplina: json(reglas.estadoInicial(definicion.contenido, cabecera.parametros, versionReglas)),
    };
    return { ok: true, partida: { cabecera, eventos: [], estado } };
  }

  // ---- iniciar ---------------------------------------------------------------------------
  function iniciar(partida: Partida, ahora: number): Partida {
    exigirMomento(ahora);
    if (partida.eventos.length > 0) return partida; // idempotente (NU-1)
    const venceEn = ahora + partida.cabecera.parametros.duracionMs;
    const ev: Evento = { secuencia: 1, tipo: "inicio", datos: { iniciadaEn: ahora, venceEn }, en: ahora };
    return {
      cabecera: partida.cabecera,
      eventos: [ev],
      estado: { ...partida.estado, ciclo: "en-curso", iniciadaEn: ahora, venceEn },
    };
  }

  // ---- sincronizar: única operación que materializa el vencimiento ----------------------
  function sincronizar(partida: Partida, ahora: number): Sincronizacion {
    exigirMomento(ahora);
    const { estado } = partida;
    if (estado.ciclo !== "en-curso" || ahora < estado.venceEn!) return { partida };
    const cierre: Cierre = { secuencia: partida.eventos.length + 1, en: estado.venceEn! };
    const ev: Evento = { secuencia: cierre.secuencia, tipo: "fin", datos: { motivo: MOTIVO_TIEMPO }, en: cierre.en };
    return {
      partida: {
        cabecera: partida.cabecera,
        eventos: [...partida.eventos, ev],
        estado: { ...estado, ciclo: "terminada", motivoFin: MOTIVO_TIEMPO },
      },
      cierre,
    };
  }

  // ---- vista: proyección pura -------------------------------------------------------------
  function vista(partida: Partida, ahora: number, visibilidad: Visibilidad = "publica"): Vista {
    const s = sincronizar(partida, ahora); // se proyecta sobre el resultado, sin quedárselo (V-2)
    const { estado, cabecera, eventos } = s.partida;
    const duracion = cabecera.parametros.duracionMs;
    const tiempoRestanteMs = estado.ciclo === "no-iniciada" ? duracion
      : estado.ciclo === "en-curso" ? Math.max(0, Math.min(duracion, estado.venceEn! - ahora)) : 0;
    return {
      ciclo: estado.ciclo,
      motivoFin: estado.motivoFin,
      iniciadaEn: estado.iniciadaEn,
      venceEn: estado.venceEn,
      tiempoRestanteMs,
      secuencia: eventos.length,
      cierrePendiente: s.cierre !== undefined,
      puntosAsegurados: puntosDe(s.partida),
      tablero: json(reglasDe(s.partida).proyectar(estado.disciplina, visibilidad, estado.ciclo)),
    };
  }

  // ---- aplicar ----------------------------------------------------------------------------
  function rechazo(partida: Partida, codigo: string, ahora: number, cierre?: Cierre): Resultado {
    return {
      tipo: "RECHAZADA", codigo, puntuable: false, ...(cierre ? { cierre } : {}),
      partida, vista: vista(partida, ahora, "publica"),
    };
  }

  function aplicar(partida: Partida, accion: unknown, ahora: number): Resultado {
    exigirMomento(ahora);
    if (partida.estado.ciclo === "no-iniciada") return rechazo(partida, RECHAZOS.NO_INICIADA, ahora);
    const s = sincronizar(partida, ahora); // la misma función, no una copia (V-5)
    if (s.cierre) return rechazo(s.partida, RECHAZOS.TIEMPO_AGOTADO, ahora, s.cierre);
    if (partida.estado.ciclo === "terminada") return rechazo(partida, RECHAZOS.PARTIDA_TERMINADA, ahora);
    if (!esObjeto(accion) || accion.secuencia !== partida.eventos.length) {
      return rechazo(partida, RECHAZOS.SECUENCIA_INVALIDA, ahora);
    }
    if (ahora < partida.eventos[partida.eventos.length - 1].en) return rechazo(partida, RECHAZOS.TIEMPO_INVALIDO, ahora);

    const { secuencia: _s, ...resto } = accion;
    const carga = json(resto);
    const reglas = reglasDe(partida);
    const { cabecera, estado } = partida;
    const r = reglas.evaluar(estado.disciplina, carga, {
      parametros: cabecera.parametros, versionReglas: cabecera.versionReglas, contexto: cabecera.contexto, en: ahora,
    });
    if ("rechazo" in r) return rechazo(partida, r.rechazo, ahora);

    const tipo = tipoDe(r.puntuable, r.finaliza);
    const resultado: ResultadoRegistrado = { tipo, codigo: r.codigo, puntuable: r.puntuable };
    const n = partida.eventos.length;
    const nuevos: Evento[] = [{ secuencia: n + 1, tipo: "accion", datos: { accion: carga, resultado }, en: ahora }];
    if (r.finaliza !== null) nuevos.push({ secuencia: n + 2, tipo: "fin", datos: { motivo: r.finaliza }, en: ahora });
    const nueva: Partida = {
      cabecera,
      eventos: [...partida.eventos, ...nuevos],
      estado: {
        ...estado,
        disciplina: json(r.estado),
        ...(r.finaliza !== null ? { ciclo: "terminada" as const, motivoFin: r.finaliza } : {}),
      },
    };
    return {
      tipo, codigo: r.codigo, puntuable: r.puntuable, ...(r.finaliza !== null ? { motivoFin: r.finaliza } : {}),
      partida: nueva, vista: vista(nueva, ahora, "publica"),
    };
  }

  // ---- reconstruir: replay con verificación (§1.4) --------------------------------------
  function reconstruir(definicion: Definicion, cabecera: Cabecera, eventos: readonly Evento[], estadoGuardado?: Estado): ResultadoReconstruccion {
    const falla = (detalle: Inconsistencia, motivo: string, indice?: number): ResultadoReconstruccion =>
      ({ ok: false, codigo: "ESTADO_INCONSISTENTE", detalle, motivo, ...(indice !== undefined ? { indice } : {}) });
    const c = cabecera as unknown as Record<string, any>;

    // 1. Cabecera completa.
    const huellaOk = esObjeto(c?.huella) && typeof c.huella.algoritmo === "string" && esEntero(c.huella.esquema)
      && typeof c.huella.valor === "string";
    const parametrosOk = esObjeto(c?.parametros) && Object.values(c.parametros).every(esEntero);
    if (!esObjeto(c) || typeof c.id !== "string" || c.id === "" || typeof c.disciplina !== "string"
      || typeof c.contexto !== "string" || typeof c.contenidoId !== "string" || !huellaOk
      || !esEntero(c.versionReglas) || !esEntero(c.versionPuntuacion) || !parametrosOk) {
      return falla("CABECERA_INVALIDA", "faltan campos o tienen otro tipo");
    }
    // 2. Algoritmo y esquema de huella conocidos (y disciplina registrada).
    const reglas = registro.get(cabecera.disciplina);
    if (!reglas) return falla("VERSION_DESCONOCIDA", `disciplina desconocida: ${cabecera.disciplina}`);
    const descriptor = reglas.huella[cabecera.huella.esquema];
    if (!huellaConocida(cabecera.huella.algoritmo, cabecera.huella.esquema) || !descriptor) {
      return falla("VERSION_DESCONOCIDA", "algoritmo o esquema de huella desconocido");
    }
    // 3. Versiones de reglas y de puntuación.
    const version = reglas.versiones[cabecera.versionReglas];
    if (!version) return falla("VERSION_DESCONOCIDA", `versionReglas desconocida: ${cabecera.versionReglas}`);
    if (!version.puntuacionCompatible.includes(cabecera.versionPuntuacion)) {
      return falla("VERSION_DESCONOCIDA", "versionPuntuacion incompatible con versionReglas");
    }
    // 4. Validez del contexto.
    if (!contextoValido(reglas, cabecera.versionReglas, cabecera.contexto, cabecera.parametros)) {
      return falla("CONTEXTO_INCOHERENTE", "contexto desconocido o parámetros no oficiales");
    }
    // 5. Misma disciplina.
    if (!esObjeto(definicion) || definicion.disciplina !== cabecera.disciplina) {
      return falla("CONTENIDO_DISTINTO", "la definición es de otra disciplina");
    }
    // 6. Correspondencia con la huella original (contexto, disciplina, versión y parámetros de la cabecera).
    let valor: string;
    try {
      valor = calcularHuella({
        contexto: cabecera.contexto, disciplina: cabecera.disciplina, versionReglas: cabecera.versionReglas,
        parametros: cabecera.parametros, contenido: definicion.contenido,
      }, descriptor).valor;
    } catch (e) {
      if (e instanceof ErrorContenido) return falla("CONTENIDO_DISTINTO", `la definición no cumple el esquema: ${e.message}`);
      throw e;
    }
    if (valor !== cabecera.huella.valor) return falla("CONTENIDO_DISTINTO", "la huella no coincide con la original");
    // 6b. El entorno de la disciplina (p. ej., el léxico) es el que declara la definición (enmienda B-4).
    const entorno = reglas.verificarEntorno?.(definicion.contenido) ?? null;
    if (entorno !== null) return falla("CONTENIDO_DISTINTO", `el entorno no es el de la definición: ${entorno}`);

    // 7. Estructura de cada evento (desviación declarada: no tiene fila propia en §1.4).
    if (!Array.isArray(eventos)) return falla("EVENTO_NO_VALIDO", "la lista de eventos no es una lista");
    for (let i = 0; i < eventos.length; i++) {
      const e = eventos[i] as any;
      const ok = esObjeto(e) && esEntero(e.secuencia) && esEntero(e.en) && esObjeto(e.datos)
        && (e.tipo === "inicio" || e.tipo === "accion" || e.tipo === "fin")
        && (e.tipo !== "inicio" || (esEntero(e.datos.iniciadaEn) && esEntero(e.datos.venceEn)))
        && (e.tipo !== "fin" || typeof e.datos.motivo === "string")
        && (e.tipo !== "accion" || (esObjeto(e.datos.resultado) && typeof e.datos.resultado.codigo === "string"
          && typeof e.datos.resultado.puntuable === "boolean" && typeof e.datos.resultado.tipo === "string"));
      if (!ok) return falla("EVENTO_NO_VALIDO", "evento mal formado", i);
    }
    // 8. Secuencia continua desde 1.
    for (let i = 0; i < eventos.length; i++) {
      if (eventos[i].secuencia !== i + 1) return falla("SECUENCIA_ROTA", `se esperaba ${i + 1}`, i);
    }
    // 9. Inicio único, primero, con la duración de la cabecera.
    let iniciadaEn: number | null = null;
    let venceEn: number | null = null;
    if (eventos.length > 0) {
      const ini = eventos[0];
      if (ini.tipo !== "inicio") return falla("INICIO_INVALIDO", "el primer evento no es el inicio", 0);
      const otro = eventos.findIndex((e, i) => i > 0 && e.tipo === "inicio");
      if (otro >= 0) return falla("INICIO_INVALIDO", "hay más de un inicio", otro);
      if (ini.en !== ini.datos.iniciadaEn || ini.datos.venceEn - ini.datos.iniciadaEn !== cabecera.parametros.duracionMs) {
        return falla("INICIO_INVALIDO", "iniciadaEn o venceEn no corresponden a la duración", 0);
      }
      iniciadaEn = ini.datos.iniciadaEn;
      venceEn = ini.datos.venceEn;
    }
    // 10. Los momentos no retroceden.
    for (let i = 1; i < eventos.length; i++) {
      if (eventos[i].en < eventos[i - 1].en || eventos[i].en < iniciadaEn!) return falla("TIEMPO_FUERA_DE_ORDEN", "momento anterior", i);
    }
    // 11. Ninguna acción en o después del vencimiento.
    for (let i = 0; i < eventos.length; i++) {
      if (eventos[i].tipo === "accion" && eventos[i].en >= venceEn!) return falla("EVENTO_FUERA_DE_TIEMPO", "acción en o después de venceEn", i);
    }
    // 12. Cierre por tiempo: en venceEn exacto y no inmediatamente después de una finalizadora.
    for (let i = 0; i < eventos.length; i++) {
      const e = eventos[i];
      if (e.tipo !== "fin" || e.datos.motivo !== MOTIVO_TIEMPO) continue;
      if (e.en !== venceEn) return falla("CIERRE_INVALIDO", "cierre por tiempo fuera de venceEn", i);
      const prev = eventos[i - 1];
      if (prev.tipo === "accion" && prev.datos.resultado.tipo === "FINALIZADORA") {
        return falla("CIERRE_INVALIDO", "cierre por tiempo después de una acción finalizadora", i);
      }
    }
    // 13. Como mucho un fin, y es el último.
    const fin = eventos.findIndex((e) => e.tipo === "fin");
    if (fin >= 0 && fin !== eventos.length - 1) return falla("EVENTO_TRAS_FIN", "hay eventos después del fin", fin + 1);
    // 14. Fin por regla: inmediatamente después de una acción, con el mismo momento.
    if (fin >= 0) {
      const e = eventos[fin];
      if (e.tipo === "fin" && e.datos.motivo !== MOTIVO_TIEMPO) {
        const prev = eventos[fin - 1];
        if (prev.tipo !== "accion") return falla("CIERRE_INVALIDO", "fin por regla sin acción inmediata antes", fin);
        if (prev.en !== e.en) return falla("CIERRE_INVALIDO", "el fin no tiene el momento de su acción", fin);
      }
    }
    // Replay con las reglas: se guarda, por acción, si finaliza según las reglas.
    const ctxBase = { parametros: cabecera.parametros, versionReglas: cabecera.versionReglas, contexto: cabecera.contexto };
    let disc: unknown = json(reglas.estadoInicial(definicion.contenido, cabecera.parametros, cabecera.versionReglas));
    const segun: { indice: number; finaliza: string | null }[] = [];
    let invalido: { indice: number; motivo: string } | null = null;
    for (let i = 0; i < eventos.length; i++) {
      const e = eventos[i];
      if (e.tipo !== "accion") continue;
      const r = reglas.evaluar(disc, json(e.datos.accion), { ...ctxBase, en: e.en });
      if ("rechazo" in r) { invalido = { indice: i, motivo: `las reglas la rechazan: ${r.rechazo}` }; break; }
      const reg = e.datos.resultado;
      segun.push({ indice: i, finaliza: r.finaliza });
      if (reg.tipo !== tipoDe(r.puntuable, r.finaliza) || reg.codigo !== r.codigo || reg.puntuable !== r.puntuable) {
        invalido = { indice: i, motivo: "el efecto registrado no es el que dan las reglas" };
        break;
      }
      disc = json(r.estado);
    }
    // 15. Fin faltante: una acción que finaliza según las reglas va seguida de su fin.
    for (const a of segun) {
      if (a.finaliza === null) continue;
      const sig = eventos[a.indice + 1];
      if (!sig || sig.tipo !== "fin" || sig.datos.motivo === MOTIVO_TIEMPO) {
        return falla("CIERRE_FALTANTE", "la acción finaliza la partida y no la sigue su fin", a.indice);
      }
    }
    // 16. Cada acción, revalidada, habría sido aceptada con el mismo efecto.
    if (invalido) return falla("EVENTO_NO_VALIDO", invalido.motivo, invalido.indice);
    // 17. El motivo del fin por regla es el que dan las reglas.
    if (fin >= 0 && eventos[fin].tipo === "fin") {
      const e = eventos[fin] as Extract<Evento, { tipo: "fin" }>;
      if (e.datos.motivo !== MOTIVO_TIEMPO) {
        const a = segun.find((x) => x.indice === fin - 1);
        if (!a || a.finaliza !== e.datos.motivo) return falla("MOTIVO_FIN_INCORRECTO", "el motivo no es el que dan las reglas", fin);
      }
    }
    const ultimo = eventos[eventos.length - 1];
    const estado: Estado = {
      ciclo: eventos.length === 0 ? "no-iniciada" : ultimo.tipo === "fin" ? "terminada" : "en-curso",
      iniciadaEn, venceEn,
      motivoFin: ultimo?.tipo === "fin" ? ultimo.datos.motivo : null,
      disciplina: disc,
    };
    // 18. Caché.
    if (estadoGuardado !== undefined && !igualesJson(estadoGuardado, estado)) {
      return falla("CACHE_DISTINTA", "el estado guardado no coincide con el recalculado");
    }
    return { ok: true, partida: { cabecera: json(cabecera), eventos: json(eventos) as Evento[], estado } };
  }

  return { crearPartida, iniciar, sincronizar, aplicar, vista, reconstruir };
}
