// Normalización de letras para comparar palabras (R-11: una sola definición).
// La usan el motor y el validador editorial (tools/content/validator.ts la importa desde acá).
// Se trasladó desde el validador sin cambios de comportamiento.
// Se pasa primero a NFC para que una ñ escrita en NFD (n + U+0303) no pierda la tilde (corrección posterior a E3.1).

/** Minúsculas, sin tildes ni diéresis; la ñ se conserva como letra distinta. */
export function normalizar(s: string): string {
  return s.normalize("NFC").toLowerCase().replace(/ñ/g, "\u0000").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\u0000/g, "ñ");
}
