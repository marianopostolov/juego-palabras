// Resolución de rutas portable (Windows, Linux, macOS).
// Regla del proyecto: nunca usar `new URL(...).pathname` para obtener una ruta del sistema.
// En Windows produce "/C:/..." (y luego "C:\C:\...") y en cualquier sistema deja los
// espacios codificados como "%20". Siempre fileURLToPath + node:path.

import path from "node:path";
import { fileURLToPath } from "node:url";

/** Raíz del repo a partir del import.meta.url de un archivo ubicado dos niveles adentro (tools/x/archivo.ts). */
export function raizDesde(metaUrl: string | URL, opciones?: { windows?: boolean }): string {
  return fileURLToPath(new URL("../../", metaUrl), opciones);
}

/** Raíz del repositorio. */
export const RAIZ = raizDesde(import.meta.url);

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Si `archivo` está en content/dias/AAAA-MM-DD/ (directamente), devuelve AAAA-MM-DD; si no, null.
 * `p` permite probar con path.win32 o path.posix desde cualquier sistema.
 */
export function carpetaDeDia(raiz: string, archivo: string, p: path.PlatformPath = path): string | null {
  const rel = p.relative(p.join(raiz, "content", "dias"), archivo);
  if (!rel || rel.startsWith("..") || p.isAbsolute(rel)) return null;
  const partes = rel.split(p.sep);
  return partes.length === 2 && FECHA.test(partes[0]) ? partes[0] : null;
}
