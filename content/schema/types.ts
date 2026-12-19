// Esquema del contenido editorial. Fuente de verdad para el validador (E1)
// y, más adelante, para las tablas de la base de datos (E6).
// Los estados y campos no cambian al pasar de archivos a tablas.

export type Disciplina = "palabra-oculta" | "conexiones" | "constructor" | "contrarreloj";

/** Ciclo de vida de un desafío. Solo una persona puede pasar algo a "aprobado". */
export type Estado =
  | "borrador"     // creado (por Claude o a mano); puede tener errores
  | "en-revision"  // pasó el validador automático; espera revisión humana
  | "aprobado"     // una persona lo revisó y lo aprobó
  | "programado"   // aprobado y con fecha UTC asignada
  | "usado"        // su fecha ya pasó; no se reutiliza en competitivo
  | "rechazado";   // descartado, con motivo

/** Transiciones permitidas. Cualquier otra es un error del validador. */
export const TRANSICIONES: Record<Estado, Estado[]> = {
  "borrador": ["en-revision", "rechazado"],
  "en-revision": ["aprobado", "borrador", "rechazado"],
  "aprobado": ["programado", "borrador", "rechazado"],
  "programado": ["usado", "aprobado", "rechazado"],
  "usado": [],
  "rechazado": ["borrador"],
};

export interface Revision {
  por: string;                 // quién revisó (persona)
  fecha: string;               // ISO 8601
  resultado: "aprobado" | "cambios" | "rechazado";
  checklist?: Record<string, boolean>;
  nota?: string;
}

export interface CambioEstado { a: Estado; fecha: string; por: string; }

export interface Desafio<P> {
  id: string;
  disciplina: Disciplina;
  idioma: "es";
  contexto: "diaria" | "libre" | "desafio";
  estado: Estado;
  fecha_programada: string | null;   // AAAA-MM-DD en UTC
  autoria: { generado_por: string; fecha: string };
  historial: CambioEstado[];
  revisiones: Revision[];
  notas_editoriales?: string;
  payload: P;
}

export interface PalabraOculta {
  objetivo: string;      // forma normalizada (minúsculas, sin tildes, ñ conservada)
  mostrar: string;       // ortografía correcta para mostrar al final
}

export interface Conexiones {
  grupos: { categoria: string; palabras: string[]; nivel: 1 | 2 | 3 | 4 }[];
  /** Palabras que podrían confundir y por qué no pertenecen a otro grupo. Obligatorio. */
  senuelos_declarados: { palabra: string; podria_parecer: string; por_que_no: string }[];
}

export interface Constructor {
  letras: string[];      // 7 letras distintas, normalizadas
  central: string;
  soluciones: string[];  // lista competitiva cerrada (normalizadas)
  /** Palabras válidas y frecuentes que se dejaron afuera a propósito, con motivo. */
  excluidas: { palabra: string; motivo: "vulgar" | "nombre-propio" | "regionalismo" | "coloquial" | "otro"; nota?: string }[];
}

export type Ejercicio =
  | { tipo: "anagrama"; letras: string; respuesta: string; dificultad: number }
  | { tipo: "intrusa"; opciones: string[]; respuesta: string; explicacion: string; dificultad: number }
  | { tipo: "definicion"; definicion: string; opciones: string[]; respuesta: string; dificultad: number }
  | { tipo: "asociacion"; pista: string; opciones: string[]; respuesta: string; dificultad: number };

export interface Contrarreloj { ejercicios: Ejercicio[]; }
