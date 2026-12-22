// Códigos de Palabra oculta (R-5: códigos, no textos; E2 §1.5 con la enmienda B-5).

export const NOMBRE = "palabra-oculta";

/** Rechazos, en el orden en que se verifican. Ninguno consume intento (R-13, P-1, P-2). */
export const RECHAZOS_PO = {
  ACCION_INVALIDA: "ACCION_INVALIDA",
  CARACTERES_INVALIDOS: "CARACTERES_INVALIDOS",
  LARGO_INCORRECTO: "LARGO_INCORRECTO",
  NO_EXISTE: "NO_EXISTE",
  REPETIDA: "REPETIDA",
} as const;

/** Hechos registrados en los eventos de acción. */
export const HECHOS_PO = {
  INTENTO_FALLIDO: "INTENTO_FALLIDO",
  INTENTO_CORRECTO: "INTENTO_CORRECTO",
} as const;

export const MOTIVOS_PO = {
  RESUELTA: "resuelta",
  SIN_INTENTOS: "sin-intentos",
} as const;

export type EstadoLetra = "correcta" | "presente" | "ausente";
export const ESTADOS_LETRA: readonly EstadoLetra[] = ["correcta", "presente", "ausente"];
