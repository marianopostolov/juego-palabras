// FNV-1a de 64 bits sobre bytes (E2 §1.8). Huella no criptográfica: puede tener colisiones
// y no protege contra trampas.

const BASE = 0xcbf29ce484222325n;
const PRIMO = 0x100000001b3n;
const MASCARA = 0xffffffffffffffffn;

/** Devuelve 16 caracteres hexadecimales en minúsculas. */
export function fnv1a64(bytes: Uint8Array): string {
  let h = BASE;
  for (const b of bytes) {
    h ^= BigInt(b);
    h = (h * PRIMO) & MASCARA;
  }
  return h.toString(16).padStart(16, "0");
}

/** FNV-1a de los bytes UTF-8 de un texto. */
export function fnv1a64Texto(texto: string): string {
  return fnv1a64(new TextEncoder().encode(texto));
}
