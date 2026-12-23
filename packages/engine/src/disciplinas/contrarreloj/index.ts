// Contrarreloj (E3.5). Se registra en el núcleo con `crearNucleo([crearContrarreloj()])`. No usa léxico.
export { crearContrarreloj, type EstadoContrarreloj } from "./reglas.ts";
export { HECHOS_CR, MINIMO_OPCIONES, MOTIVOS_CR, NOMBRE, RECHAZOS_CR, TIPOS, type TipoEjercicio } from "./codigos.ts";
export type { AccionContrarreloj, ContenidoContrarreloj, Ejercicio } from "./validacion.ts";
export type { EjercicioVisible, TableroCompleto, TableroPublico } from "./vista.ts";
