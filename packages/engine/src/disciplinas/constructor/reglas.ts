// Reglas de Constructor (E2 §2.3 y §1.5, con las enmiendas de docs/e2-enmiendas-e3.4.md).
// Determinista (R-1): no lee reloj, contexto ni léxico. Clasifica solo con los dos conjuntos cerrados
// de la definición (R-8): solo puntúa lo que está en `lista`; `fueraDeLista` solo informa que existe.
// No hay intentos, vidas ni penalidades: todo rechazo deja la partida igual.

import { compararCadenas, ESQUEMA_1 } from "../../contenido/huella/index.ts";
import { CONTEXTOS, type Evaluacion, type Parametros, type ReglasDisciplina } from "../../nucleo/index.ts";
import { HECHOS_CO, LARGO_MINIMO, MOTIVOS_CO, NOMBRE, RECHAZOS_CO } from "./codigos.ts";
import { formaComparable, largo, palabraDe, usaPanel, verificarContenido, type ContenidoConstructor } from "./validacion.ts";
import { proyectar } from "./vista.ts";

export interface EstadoConstructor {
  /** Panel en su orden, incluida la central. */
  readonly letras: readonly string[];
  readonly central: string;
  /** Ordenadas con compararCadenas. Listas y no Set: el estado tiene que poder serializarse en JSON. */
  readonly lista: readonly string[];
  readonly fueraDeLista: readonly string[];
  /** Palabras de la lista encontradas, normalizadas, en el orden en que se encontraron. */
  readonly encontradas: readonly string[];
  readonly largoMinimo: number;
}

/** Parámetros oficiales (E2 §1.4): iguales en diaria y práctica. */
const OFICIALES: Parametros = { duracionMs: 60_000, largoMinimo: LARGO_MINIMO };
const parametrosOficiales = (contexto: string): Parametros | null =>
  (CONTEXTOS as readonly string[]).includes(contexto) ? { ...OFICIALES } : null;

export function crearConstructor(): ReglasDisciplina<EstadoConstructor> {
  return {
    nombre: NOMBRE,
    versionReglasActual: 1,
    versionPuntuacionActual: 1,
    versiones: { 1: { puntuacionCompatible: [1], parametrosOficiales } },
    huella: { 1: ESQUEMA_1[NOMBRE] },
    verificarContenido,
    estadoInicial(c, parametros) {
      const { letras, central, lista, fueraDeLista } = c as ContenidoConstructor;
      return {
        letras: [...letras], central,
        lista: [...lista].sort(compararCadenas), fueraDeLista: [...fueraDeLista].sort(compararCadenas),
        encontradas: [], largoMinimo: parametros.largoMinimo,
      };
    },
    evaluar(e, accion): Evaluacion<EstadoConstructor> {
      const palabra = palabraDe(accion);
      if (palabra === null) return { rechazo: RECHAZOS_CO.ACCION_INVALIDA };
      const w = formaComparable(palabra);
      if (largo(w) < e.largoMinimo) return { rechazo: RECHAZOS_CO.MUY_CORTA };
      if (!w.includes(e.central)) return { rechazo: RECHAZOS_CO.FALTA_CENTRAL };
      if (!usaPanel(w, new Set(e.letras))) return { rechazo: RECHAZOS_CO.LETRA_FUERA };
      if (e.encontradas.includes(w)) return { rechazo: RECHAZOS_CO.YA_ENCONTRADA };
      if (e.lista.includes(w)) {
        const encontradas = [...e.encontradas, w];
        const finaliza = encontradas.length === e.lista.length ? MOTIVOS_CO.COMPLETA : null;
        return { estado: { ...e, encontradas }, codigo: HECHOS_CO.PALABRA_ENCONTRADA, puntuable: true, finaliza };
      }
      if (e.fueraDeLista.includes(w)) return { rechazo: RECHAZOS_CO.FUERA_DE_LISTA };
      return { rechazo: RECHAZOS_CO.NO_EXISTE };
    },
    proyectar: (e, visibilidad) => proyectar(e, visibilidad),
  };
}
