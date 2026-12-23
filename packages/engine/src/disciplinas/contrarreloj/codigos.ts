// Códigos y constantes de Contrarreloj (E2 §2.4 y §1.5, enmiendas T-3, T-4 y T-6 de docs/e2-enmiendas-e3.5.md).

export const NOMBRE = "contrarreloj";
export const TIPOS = ["anagrama", "intrusa", "definicion", "asociacion"] as const;
export type TipoEjercicio = (typeof TIPOS)[number];
/** Mínimo de opciones que exige el motor (DCR-5). El mínimo editorial de 3 sigue en E1. */
export const MINIMO_OPCIONES = 2;

/** Rechazos, en el orden de verificación de T-4. Ninguno modifica la partida. */
export const RECHAZOS_CR = {
  ACCION_INVALIDA: "ACCION_INVALIDA",
  /** Índice que no es el del ejercicio actual, o no hay ejercicio actual (guarda de DCR-8). */
  FUERA_DE_TURNO: "FUERA_DE_TURNO",
  /** Con opciones: el texto no coincide en NFC con ninguna opción (DCR-4). */
  OPCION_INVALIDA: "OPCION_INVALIDA",
  /** Anagrama: el texto no usa exactamente las letras del enunciado (P-9). */
  LETRAS_INCORRECTAS: "LETRAS_INCORRECTAS",
} as const;

/** Respuestas válidas: las dos avanzan al ejercicio siguiente. */
export const HECHOS_CR = { ACIERTO: "ACIERTO", FALLO: "FALLO" } as const;
export const MOTIVOS_CR = { SIN_EJERCICIOS: "sin-ejercicios" } as const;
