// Esquema 1 de la huella (E2 §1.8): qué campos de cada disciplina entran, con qué tipos,
// qué colecciones se ordenan y qué unicidad se exige. Describe la forma de los datos,
// no las reglas de juego.

import { compararCadenas } from "./comparar.ts";
import { ErrorContenido, porCampo, porValor, type Descriptor } from "./canonico.ts";

/** Descriptor de una disciplina para un esquema de huella. */
export interface DescriptorDisciplina {
  readonly parametros: Descriptor;
  readonly contenido: Descriptor;
  /** Unicidad entre campos que no se puede expresar con conjuntos. Lanza ErrorContenido. */
  readonly verificar?: (contenidoCanonico: any) => void;
}

const cadena: Descriptor = { t: "cadena" };
const entero: Descriptor = { t: "entero" };
const objeto = (campos: Record<string, Descriptor>): Descriptor => ({ t: "objeto", campos });
const lista = (de: Descriptor): Descriptor => ({ t: "lista", de });
const conjunto = (de: Descriptor, orden: (a: any, b: any) => number, empate?: (a: any, b: any) => string): Descriptor =>
  ({ t: "conjunto", de, orden, ...(empate ? { empate } : {}) });

/** Grupos de Conexiones: 1.º nivel ascendente, 2.º el primer id del grupo ya ordenado. */
export function ordenGrupos(a: { nivel: number; ids: string[] }, b: { nivel: number; ids: string[] }): number {
  if (a.nivel !== b.nivel) return a.nivel - b.nivel;
  // Sin ids[0] no se puede aplicar el desempate de §1.8: se informa empate y canonizar lo rechaza
  // como cualquier elemento repetido (detalle de implementación, no una regla de orden nueva).
  if (a.ids.length === 0 || b.ids.length === 0) return 0;
  return compararCadenas(a.ids[0], b.ids[0]);
}

/** Mensaje cuando dos grupos empatan en nivel e ids[0]. */
function empateGrupos(a: { nivel: number; ids: string[] }, b: { nivel: number; ids: string[] }): string {
  if (a.ids.length === 0 || b.ids.length === 0) {
    return `grupo sin ids en el nivel ${a.nivel}: no se puede desempatar por ids[0]`;
  }
  return `el id "${a.ids[0]}" aparece en más de un grupo`;
}

function verificarConexiones(c: { palabras: { id: string }[]; grupos: { ids: string[] }[]; ordenGrilla: string[] }): void {
  const ids = new Set(c.palabras.map((p) => p.id));
  const enGrupos = new Map<string, number>();
  for (const g of c.grupos) for (const id of g.ids) enGrupos.set(id, (enGrupos.get(id) ?? 0) + 1);
  for (const [id, n] of enGrupos) {
    if (!ids.has(id)) throw new ErrorContenido("contenido.grupos", `el id "${id}" no está en palabras`);
    if (n > 1) throw new ErrorContenido("contenido.grupos", `el id "${id}" aparece en más de un grupo`);
  }
  for (const id of ids) {
    if (!enGrupos.has(id)) throw new ErrorContenido("contenido.grupos", `el id "${id}" no aparece en ningún grupo`);
  }
  const grilla = new Set(c.ordenGrilla);
  if (grilla.size !== c.ordenGrilla.length) throw new ErrorContenido("contenido.ordenGrilla", "id repetido");
  if (grilla.size !== ids.size || [...grilla].some((id) => !ids.has(id))) {
    throw new ErrorContenido("contenido.ordenGrilla", "no contiene exactamente los id de palabras");
  }
}

function verificarConstructor(c: { lista: string[]; fueraDeLista: string[] }): void {
  const enLista = new Set(c.lista);
  const ambas = c.fueraDeLista.filter((p) => enLista.has(p));
  if (ambas.length) throw new ErrorContenido("contenido", `palabra en lista y en fueraDeLista: ${ambas.join(", ")}`);
}

export const ESQUEMA_1: Readonly<Record<string, DescriptorDisciplina>> = {
  "palabra-oculta": {
    parametros: objeto({ duracionMs: entero, intentos: entero }),
    contenido: objeto({
      objetivo: cadena,
      lexico: objeto({ id: cadena, huella: { t: "cadena", patron: /^[0-9a-f]{16}$/ } }),
    }),
  },
  conexiones: {
    parametros: objeto({ duracionMs: entero, erroresPermitidos: entero }),
    contenido: objeto({
      palabras: conjunto(objeto({ id: cadena, texto: cadena }), porCampo("id")),
      grupos: conjunto(objeto({ nivel: entero, ids: conjunto(cadena, porValor) }), ordenGrupos, empateGrupos),
      ordenGrilla: lista(cadena),
    }),
    verificar: verificarConexiones,
  },
  constructor: {
    parametros: objeto({ duracionMs: entero, largoMinimo: entero }),
    contenido: objeto({
      letras: lista(cadena),
      central: cadena,
      lista: conjunto(cadena, porValor),
      fueraDeLista: conjunto(cadena, porValor),
    }),
    verificar: verificarConstructor,
  },
  contrarreloj: {
    parametros: objeto({ duracionMs: entero }),
    contenido: objeto({
      ejercicios: lista(objeto({ tipo: cadena, enunciado: cadena, opciones: lista(cadena), respuesta: cadena, dificultad: entero })),
    }),
  },
};
