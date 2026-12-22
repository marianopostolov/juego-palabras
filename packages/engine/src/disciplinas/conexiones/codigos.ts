// Códigos de Conexiones (R-5: códigos, no textos; E2 §1.5 con la enmienda C-4).

export const NOMBRE = "conexiones";

/** Rechazos. Ninguno modifica la partida (R-13). */
export const RECHAZOS_CX = {
  ACCION_INVALIDA: "ACCION_INVALIDA",
  PALABRA_INVALIDA: "PALABRA_INVALIDA",
  YA_RESUELTA: "YA_RESUELTA",
  GRUPO_REPETIDO: "GRUPO_REPETIDO",
} as const;

/** Hechos registrados en los eventos de acción. */
export const HECHOS_CX = {
  SELECCIONADA: "SELECCIONADA",
  DESMARCADA: "DESMARCADA",
  GRUPO_RESUELTO: "GRUPO_RESUELTO",
  GRUPO_INCORRECTO: "GRUPO_INCORRECTO",
} as const;

export const MOTIVOS_CX = {
  COMPLETA: "completa",
  SIN_VIDAS: "sin-vidas",
} as const;

export const PALABRAS = 16;
export const GRUPOS = 4;
export const POR_GRUPO = 4;
