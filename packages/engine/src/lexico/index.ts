// Léxico de validación (E2 §1.2). Solo la interfaz: el motor no trae datos.
// Quien crea la partida inyecta una implementación (en E3.2, la de Palabra oculta).

export interface Lexico {
  /** Identificador del léxico, el mismo que entra en la huella de Palabra oculta (§1.8). */
  readonly id: string;
  /**
   * Huella declarada del léxico (`huellaLexico`, §1.8), la que entra en la huella de Palabra oculta.
   * La declara quien construye el léxico; el motor no la recalcula. Identifica el léxico, no
   * demuestra su autenticidad: no es un mecanismo antifraude (enmienda B-4).
   */
  readonly huella: string;
  /** ¿Existe la forma normalizada (con `normalizar`) en el léxico? */
  existe(formaNormalizada: string): boolean;
  /** Formas escritas (con tildes) que corresponden a una forma normalizada; vacío si no existe. */
  formas(formaNormalizada: string): readonly string[];
}
