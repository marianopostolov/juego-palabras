// Conexiones (E3.3). Se registra en el núcleo con `crearNucleo([crearConexiones()])`.
export { crearConexiones, type EstadoConexiones } from "./reglas.ts";
export { GRUPOS, HECHOS_CX, MOTIVOS_CX, NOMBRE, PALABRAS, POR_GRUPO, RECHAZOS_CX } from "./codigos.ts";
export type { ContenidoConexiones, Grupo, Palabra } from "./validacion.ts";
