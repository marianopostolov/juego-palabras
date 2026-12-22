// Códigos que devuelve el núcleo (R-5: códigos, no textos). La interfaz los traduce.

/** Rechazos genéricos de `aplicar` (E2 §1.5). Los de cada disciplina los define la disciplina. */
export const RECHAZOS = {
  NO_INICIADA: "NO_INICIADA",
  PARTIDA_TERMINADA: "PARTIDA_TERMINADA",
  SECUENCIA_INVALIDA: "SECUENCIA_INVALIDA",
  TIEMPO_AGOTADO: "TIEMPO_AGOTADO",
  /** Desviación declarada en E3.1: `ahora` anterior al último evento (reloj que retrocede). */
  TIEMPO_INVALIDO: "TIEMPO_INVALIDO",
} as const;

/** Errores de `crearPartida`. */
export const ERRORES_CREACION = {
  ERROR_CONTENIDO: "ERROR_CONTENIDO",
  CONTEXTO_INCOHERENTE: "CONTEXTO_INCOHERENTE",
  VERSION_DESCONOCIDA: "VERSION_DESCONOCIDA",
} as const;

/** Detalles posibles de `ESTADO_INCONSISTENTE` en `reconstruir` (el orden de verificación está en nucleo.ts, §1.4). */
export const INCONSISTENCIAS = [
  "CABECERA_INVALIDA",
  "VERSION_DESCONOCIDA",
  "CONTEXTO_INCOHERENTE",
  "CONTENIDO_DISTINTO",
  "EVENTO_NO_VALIDO",
  "SECUENCIA_ROTA",
  "INICIO_INVALIDO",
  "TIEMPO_FUERA_DE_ORDEN",
  "EVENTO_FUERA_DE_TIEMPO",
  "CIERRE_INVALIDO",
  "EVENTO_TRAS_FIN",
  "CIERRE_FALTANTE",
  "MOTIVO_FIN_INCORRECTO",
  "CACHE_DISTINTA",
] as const;
export type Inconsistencia = (typeof INCONSISTENCIAS)[number];

/** Contextos conocidos hoy (E2 §1.4). */
export const CONTEXTOS = ["diaria", "practica"] as const;

export const MOTIVO_TIEMPO = "tiempo";
