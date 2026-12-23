// Reglas de Contrarreloj (E2 §2.4 y §1.5, con las enmiendas de docs/e2-enmiendas-e3.5.md).
// Determinista (R-1): no lee reloj, contexto ni léxico. Solo vale la respuesta editorial (P-11).
// Cada respuesta válida, acierto o fallo, avanza; los rechazos dejan la partida igual (R-13).

import { ESQUEMA_1 } from "../../contenido/huella/index.ts";
import { normalizar } from "../../texto/index.ts";
import { CONTEXTOS, type Evaluacion, type Parametros, type ReglasDisciplina } from "../../nucleo/index.ts";
import { HECHOS_CR, MOTIVOS_CR, NOMBRE, RECHAZOS_CR } from "./codigos.ts";
import {
  accionDe, esOpcion, formaAnagrama, igualesNfc, mismasLetras, verificarContenido, type ContenidoContrarreloj, type Ejercicio,
} from "./validacion.ts";
import { proyectar } from "./vista.ts";

export interface EstadoContrarreloj {
  readonly ejercicios: readonly Ejercicio[];
  /**
   * Interno, siempre number: 0 antes de iniciar; = ejercicios.length al terminar por sin-ejercicios.
   * No es el `actual` de la vista: ese es EjercicioVisible | null (DCR-9).
   */
  readonly actual: number;
  /** Acierto (true) o fallo (false) por ejercicio respondido, en orden. */
  readonly resultados: readonly boolean[];
}

/** Parámetros oficiales (E2 §1.4): iguales en diaria y práctica. */
const OFICIALES: Parametros = { duracionMs: 60_000 };
const parametrosOficiales = (contexto: string): Parametros | null =>
  (CONTEXTOS as readonly string[]).includes(contexto) ? { ...OFICIALES } : null;

export function crearContrarreloj(): ReglasDisciplina<EstadoContrarreloj> {
  return {
    nombre: NOMBRE,
    versionReglasActual: 1,
    versionPuntuacionActual: 1,
    versiones: { 1: { puntuacionCompatible: [1], parametrosOficiales } },
    huella: { 1: ESQUEMA_1[NOMBRE] },
    verificarContenido,
    estadoInicial(c) {
      const { ejercicios } = c as ContenidoContrarreloj;
      return {
        ejercicios: ejercicios.map(({ tipo, enunciado, opciones, respuesta, dificultad }) =>
          ({ tipo, enunciado, opciones: [...opciones], respuesta, dificultad })),
        actual: 0,
        resultados: [],
      };
    },
    evaluar(e, accion): Evaluacion<EstadoContrarreloj> {
      const a = accionDe(accion);
      if (a === null) return { rechazo: RECHAZOS_CR.ACCION_INVALIDA };
      // Guarda defensiva (DCR-8): sin ejercicio actual, ninguna acción entra.
      if (e.actual >= e.ejercicios.length || a.indice !== e.actual) return { rechazo: RECHAZOS_CR.FUERA_DE_TURNO };
      const ej = e.ejercicios[e.actual];
      let acierto: boolean;
      if (ej.tipo === "anagrama") {
        const w = formaAnagrama(a.respuesta);
        if (!mismasLetras(w, normalizar(ej.enunciado))) return { rechazo: RECHAZOS_CR.LETRAS_INCORRECTAS };
        acierto = w === normalizar(ej.respuesta);
      } else {
        if (!esOpcion(a.respuesta, ej.opciones)) return { rechazo: RECHAZOS_CR.OPCION_INVALIDA };
        acierto = igualesNfc(a.respuesta, ej.respuesta);
      }
      const actual = e.actual + 1;
      return {
        estado: { ...e, actual, resultados: [...e.resultados, acierto] },
        codigo: acierto ? HECHOS_CR.ACIERTO : HECHOS_CR.FALLO,
        puntuable: acierto,
        // Invariante (DCR-8): al responder el último, termina en esta misma acción (P-12).
        finaliza: actual === e.ejercicios.length ? MOTIVOS_CR.SIN_EJERCICIOS : null,
      };
    },
    proyectar,
  };
}
