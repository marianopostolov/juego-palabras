// Palabra oculta (E3.2). Se registra en el núcleo con `crearNucleo([crearPalabraOculta(lexico)])`.
export { crearPalabraOculta, evaluarLetras, type EstadoPalabraOculta, type Intento, type LetraEvaluada } from "./reglas.ts";
export { ESTADOS_LETRA, HECHOS_PO, MOTIVOS_PO, NOMBRE, RECHAZOS_PO, type EstadoLetra } from "./codigos.ts";
export { LARGO_MAXIMO, LARGO_MINIMO } from "./validacion.ts";
