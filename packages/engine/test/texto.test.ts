// Regresión: normalización de la ñ escrita en NFD (n + U+0303), hallazgo de la revisión de E3.1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizar } from "../src/texto/index.ts";
import { normalizar as normalizarValidador } from "../../../tools/content/validator.ts";

test("normalizar conserva la ñ escrita en NFD", () => {
  assert.equal(normalizar("man\u0303ana"), "mañana");   // ñ minúscula en NFD
  assert.equal(normalizar("MAN\u0303ANA"), "mañana");   // Ñ mayúscula en NFD
  assert.equal(normalizar("N\u0303"), "ñ");
  assert.equal(normalizar("n\u0303"), "ñ");
  // NFC y NFD dan lo mismo
  assert.equal(normalizar("año"), normalizar("an\u0303o"));
  // el validador usa la misma función (R-11)
  assert.equal(normalizarValidador("an\u0303o"), "año");
});

test("normalizar mantiene el comportamiento anterior en NFC", () => {
  assert.equal(normalizar("Ñandú"), "ñandu");
  assert.equal(normalizar("pingüino"), "pinguino");
  assert.equal(normalizar("CAMIÓN"), "camion");
  // tildes en NFD (sin ñ): se quitan igual que antes
  assert.equal(normalizar("camio\u0301n"), "camion");
  assert.equal(normalizar("pingu\u0308ino"), "pinguino");
});
