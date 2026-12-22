// Códigos y constantes de Constructor (E2 §2.3 y §1.5, enmiendas O-4 y O-5 de docs/e2-enmiendas-e3.4.md).

export const NOMBRE = "constructor";
/** Mínimo de letras: única definición (O-5). La usan los parámetros oficiales y el contenido válido. */
export const LARGO_MINIMO = 4;
export const LETRAS_PANEL = 7;

/** Rechazos, en el orden de verificación de O-4. Ninguno modifica la partida. */
export const RECHAZOS_CO = {
  ACCION_INVALIDA: "ACCION_INVALIDA",
  MUY_CORTA: "MUY_CORTA",
  FALTA_CENTRAL: "FALTA_CENTRAL",
  LETRA_FUERA: "LETRA_FUERA",
  YA_ENCONTRADA: "YA_ENCONTRADA",
  /** «Existe, pero no está en la lista de hoy» (D10). Incluye las excluidas a propósito (O-2). */
  FUERA_DE_LISTA: "FUERA_DE_LISTA",
  NO_EXISTE: "NO_EXISTE",
} as const;

export const HECHOS_CO = { PALABRA_ENCONTRADA: "PALABRA_ENCONTRADA" } as const;
export const MOTIVOS_CO = { COMPLETA: "completa" } as const;
