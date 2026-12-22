# Propuesta técnica de E3.4: Constructor

**Fecha:** 2026-12-22 · **Base:** `b250b42` (E3.3 aprobada) · **Estado:** propuesta para revisión. No incluye código ni commits, y no modifica documentos aprobados.

**Referencias:**
- E2 v0.6 (`docs/e2-diseno-motor.md`): §1.4, §1.5, §1.8, §2.3 y §5.4.
- Enmiendas de E3.1, E3.2 (`docs/e2-enmiendas-e3.2.md`) y E3.3 (`docs/e2-enmiendas-e3.3.md`).
- E1: `content/schema/types.ts`, `tools/content/validator.ts`, `content/config.json`, `docs/contenido/sistema-editorial.md` y la muestra `content/dias/2027-01-04/constructor.json`.

## 0. Resumen

Constructor encaja en el núcleo actual sin tocarlo. **Es la disciplina más simple en estados**: no tiene vidas ni intentos y todo rechazo es gratis. **También es la más delicada en contenido**: el motor clasifica una palabra solo con dos conjuntos cerrados que vienen en la definición, `lista` y `fueraDeLista`. No consulta el léxico. Por eso la calidad de esos dos conjuntos lo decide todo.

Encontré tres puntos que requieren tu decisión antes de implementar:
- **DCO-1:** de dónde sale `fueraDeLista`. Hay una contradicción con la hoja de ruta de E2.
- **DCO-2:** qué responde el juego ante una palabra excluida a propósito ("bloqueada").
- **DCO-3:** qué se ve al terminar en práctica.

Además hay una limitación que conviene que conozcas (L-1): las palabras se muestran sin tildes.

## 1. Diagnóstico de la arquitectura actual

**Lo que ya existe y se reutiliza sin cambios** (seguro, lo inspeccioné en `b250b42`):

| Pieza | Qué aporta a Constructor |
|---|---|
| Núcleo `crearNucleo` | Ciclo de vida, `secuencia`, tiempo y cierre por `venceEn`, los cuatro tipos de resultado, replay con `evaluar`, `CIERRE_FALTANTE`, `MOTIVO_FIN_INCORRECTO`, `CONTEXTO_INCOHERENTE`, `CONTENIDO_DISTINTO` y `EVENTO_NO_VALIDO`. Los rechazos no generan eventos (§1.5, tipo 1) |
| `contenido/huella`, `ESQUEMA_1.constructor` | **Ya está definido desde E3.1:** `parametros {duracionMs, largoMinimo}` y `contenido {letras: lista, central, lista: conjunto, fueraDeLista: conjunto}`. `verificarConstructor` ya rechaza una palabra que esté en los dos conjuntos. Los campos extra dan `ERROR_CONTENIDO` |
| `texto/normalizar` | Minúsculas, sin tildes ni diéresis, ñ conservada como letra distinta y NFC previo (corrección de E3.1). Es la misma función que usa el validador de E1 (R-11) |
| Patrón de Conexiones | Estructura `codigos / validacion / reglas / vista / index`, `parametrosOficiales` por contexto y la prueba de visibilidad por inspección de claves |
| `dependencias.test.ts` (NU-11) | Solo hay que agregar la fila de `disciplinas/constructor` |

**En qué Constructor no se parece a las otras disciplinas:**
- **No usa léxico.** Esto lo decidió R-8 y lo confirma E2 §1.6. Palabra oculta valida contra el diccionario inyectado. Constructor responde «existe» solo si la palabra está en `fueraDeLista`. Por eso no tiene `verificarEntorno`.
- **No tiene recurso que se consuma.** No hay intentos, vidas ni errores. Solo termina por tiempo (60 s) o al completar la lista (P-8).
- **La entrada es texto libre.** En Conexiones la entrada era un id cerrado. Acá hay que definir cómo se normaliza y en qué orden se rechaza (§2.3).
- **El formato editorial de E1 no coincide con el esquema 1 del motor** (§2.1). En E1 son `soluciones` y `excluidas` con motivo. En el motor son `lista` y `fueraDeLista` sin motivo. Alguien tiene que traducir uno al otro: ese es DCO-1.

## 2. Reglas y decisiones técnicas

### 2.1. Representación (aspectos 1 y 2)

La definición usa el esquema 1 vigente, sin cambios:

```ts
interface ContenidoConstructor {
  letras: string[];        // 7 letras del panel, en orden; incluye la central
  central: string;         // 1 letra, ∈ letras
  lista: string[];         // soluciones competitivas (conjunto; el orden no cambia la huella)
  fueraDeLista: string[];  // palabras que existen y son formables, pero no puntúan (conjunto)
}
// parametros: { duracionMs: 60000, largoMinimo: 4 } en "diaria" y en "practica"
```

**Correspondencia con E1** (la hace el adaptador; ver DCO-1):
- `letras` y `central`: se copian igual.
- `lista` = `soluciones`.
- `fueraDeLista` = las palabras del diccionario que se pueden formar (largo ≥ 4, con la central y solo con letras del panel) y no están en `soluciones`. Incluye las `excluidas` si se aprueba DCO-2. El `motivo` y la `nota` de E1 **nunca** llegan al motor.

**`verificarContenido` (contenido válido).** Si falla alguna regla, da `ERROR_CONTENIDO` al crear la partida:
- `letras` tiene exactamente 7 elementos. Cada uno es una sola letra de `a` a `z` o `ñ`, ya normalizada (minúscula, sin tilde), y no se repite.
- `central` es una de las `letras`.
- `lista` tiene al menos 1 palabra.
- Cada palabra de `lista` y de `fueraDeLista`:
  - está normalizada (`normalizar(p) === p`);
  - tiene al menos 4 letras;
  - contiene la central;
  - usa solo letras del panel (pueden repetirse);
  - no tiene espacios.
- Ninguna palabra está en los dos conjuntos. Esto ya lo verifica la huella.
- `fueraDeLista` puede estar vacío.

**La cantidad de soluciones (20 a 30) no la verifica el motor.** Es una regla editorial y ya la aplica E1: fuera de 15-40 es error y fuera de 20-30 es aviso, según `content/config.json`. Si el motor la duplicara, habría dos fuentes de configuración para la misma regla. El motor solo exige que la lista no esté vacía, porque si no la partida no se podría completar.

**El mínimo de 4 letras del contenido** se verifica con la constante `LARGO_MINIMO = 4`, que es la misma que usa `parametrosOficiales`. `verificarContenido` no recibe los parámetros, y `CONTEXTO_INCOHERENTE` ya garantiza que `largoMinimo` vale 4.

### 2.2. Normalización (aspecto 4)

La entrada es `{ palabra: string }`. Se procesa así:

`w = normalizar(palabra.trim())`

- **Mayúsculas:** no importan (`PATO` es `pato`).
- **Tildes y diéresis:** se ignoran (`pápa` es `papa`; `güe` es `gue`).
- **NFD:** se ve igual que NFC.
- **La ñ es distinta de la n.** Con un panel sin ñ, `niño` da `LETRA_FUERA`. Con un panel con ñ, `nino` no coincide con `niño`.
- **El largo se cuenta en letras** (code points después de normalizar): `ñ` cuenta 1.
- **La forma que queda en el evento es la que mandó el jugador.** El núcleo guarda la acción sin modificarla. Como el replay vuelve a normalizar, el resultado es determinista (seguro).

### 2.3. Orden de verificación de un envío (aspectos 3, 5, 6, 7 y 8)

Es el orden de E2 §2.3 más el paso 0, que tienen todas las disciplinas:

| Orden | Condición | Código | Tipo |
|---|---|---|---|
| 0 | La acción no es exactamente `{palabra: string}` | `ACCION_INVALIDA` | Rechazada |
| 1 | `w` tiene menos de `largoMinimo` letras (incluye el vacío y los espacios solos) | `MUY_CORTA` | Rechazada |
| 2 | `w` no contiene la central | `FALTA_CENTRAL` | Rechazada |
| 3 | `w` tiene algún carácter fuera del panel (incluye espacios internos, guiones, dígitos y letras que no están en el panel) | `LETRA_FUERA` | Rechazada |
| 4 | `w` ya está en encontradas | `YA_ENCONTRADA` | Rechazada |
| 5 | `w` está en `lista` | `PALABRA_ENCONTRADA` | Aceptada con puntos. Si es la última, finalizadora `completa` |
| 6 | `w` está en `fueraDeLista` | `FUERA_DE_LISTA` («Existe, pero no está en la lista de hoy») | Rechazada informativa |
| 7 | Cualquier otro caso | `NO_EXISTE` | Rechazada |

**Ningún rechazo consume nada** (aspecto 8). No hay recurso que gastar, no se agregan eventos y la secuencia no avanza (§1.5). Mandar 200 envíos inválidos deja la partida idéntica (CO-8).

**Una palabra válida que no está en la lista** (aspecto 7) da `FUERA_DE_LISTA`. Ese código solo le dice al jugador que la palabra **que él escribió** existe. No revela ninguna otra palabra, cuántas hay, el motivo ni si fue excluida a propósito. La interfaz muestra el texto de D10 sin puntos ni penalidad.

**Pronombres enclíticos** (D11 y punto 1 de la decisión editorial): `apalealo` y formas parecidas dan `FUERA_DE_LISTA` si están en el conjunto. El motor no los identifica como enclíticos ni lo necesita: **solo puntúa lo que está en `lista`**, y esa lista es cerrada y editorial. Por eso un enclítico no puede convertirse en solución de forma automática (seguro). La garantía depende de que nadie arme `lista` a partir del diccionario: es una condición para el adaptador de E3.8 (§6, R-2).

**Largo máximo** (aspecto 5): **no hay un máximo como regla de juego.** Las letras se pueden repetir, así que cualquier largo es formable, y una palabra larga de la lista (`apetito`) tiene que valer. Tampoco hace falta un tope técnico: los rechazos no se guardan, y lo único que entra en un evento es una palabra de la lista, que ya tiene un largo acotado. Una entrada de 1000 caracteres se rechaza igual que cualquier otra y no deja rastro (CO-15).

### 2.4. Finalización (aspecto 9)

| Motivo | Cuándo | Puntuable |
|---|---|---|
| `completa` | Se encuentra la última palabra de `lista`. El envío y el fin quedan consecutivos y con el mismo `en` (P-8) | Sí |
| `tiempo` | Llega a `venceEn = inicio + 60000`. Lo cierra el núcleo | — |

No existe un fin por rechazos ni por inactividad.

### 2.5. Vista (aspecto 10)

| Campo | Pública | Completa |
|---|---|---|
| `letras` (orden del panel), `central` | ✓ | ✓ |
| `encontradas`: palabras normalizadas, en el orden en que se encontraron | ✓ | ✓ |
| `progreso`: `{ encontradas: n, total: lista.length }` (es el "12 de 26") | ✓ | ✓ |
| `pendientes`: ordenadas con `compararCadenas` | **nunca** | ✓ |

- **El motor no devuelve `letrasPermitidas`.** E2 la menciona como ayuda no autoritativa, pero es lo mismo que `letras`. La interfaz usa `letras` directamente. (Es una decisión técnica menor; si preferís el campo, se agrega sin otro efecto.)
- **La vista pública nunca incluye nada de esto**, ni durante la partida ni al terminar:
  - `pendientes`, ni el largo ni la inicial de una pendiente;
  - `fueraDeLista` ni su tamaño;
  - las excluidas ni sus motivos;
  - si existe un pangrama;
  - la última respuesta rechazada (el código de rechazo lo recibe solo quien envió).
- **Limitación R-4 (prototipo):** la definición completa, con `lista` y `fueraDeLista`, viaja al navegador. Esto ya está aceptado en E2 y se resuelve con backend (P-20).

### 2.6. Eventos, replay, reconstrucción y huella (aspecto 11)

- **Eventos.** Solo `PALABRA_ENCONTRADA` genera un evento, del tipo 3 o del tipo 4 si es la última. Su forma es `{ accion: { palabra }, resultado }`.
- **Replay.** El núcleo vuelve a evaluar cada evento. Si una palabra registrada como encontrada no está en la lista, o ya estaba encontrada, se obtiene un rechazo en lugar del resultado guardado, y eso da `EVENTO_NO_VALIDO`. No hace falta código nuevo en el núcleo.
- **La última palabra sin su evento de fin** da `CIERRE_FALTANTE`.
- **Un `largoMinimo` distinto de 4** da `CONTEXTO_INCOHERENTE`.
- **Huella (esquema 1, sin cambios).** Cambia si cambia la central, una letra, el orden del panel, una palabra de `lista` o una de `fueraDeLista`. No cambia si se reordenan `lista` o `fueraDeLista`. Cambiar el orden del panel cambia la huella porque `letras` es una lista. Eso coincide con E2 §1.8.

### 2.7. Práctica y diaria (aspecto 12)

- Las reglas y los parámetros son los mismos: 60 s y mínimo 4 letras.
- La huella incluye el contexto. Por eso, si una partida de práctica se presenta como diaria, da `CONTENIDO_DISTINTO`.
- Lo que se ve al terminar en práctica es DCO-3.

### 2.8. Puntuación futura (aspecto 13)

- Cada `PALABRA_ENCONTRADA` es un hecho puntuable, y la palabra queda en el evento. Con eso la capa de puntuación (P-17) puede calcular después el largo, si la palabra es pangrama y el momento en que se encontró (P-16), sin cambiar el formato.
- `FUERA_DE_LISTA` vale 0 (D10) y nunca entra en un evento.
- `puntosAsegurados` es `null`, igual que en E3.2 y E3.3.
- En esta etapa no se implementa ninguna fórmula.

## 3. Contratos e interfaces previstos

```ts
// disciplinas/constructor/codigos.ts
export const NOMBRE = "constructor";
export const LARGO_MINIMO = 4;
export const LETRAS_PANEL = 7;
export const RECHAZOS_CO = { ACCION_INVALIDA, MUY_CORTA, FALTA_CENTRAL, LETRA_FUERA,
  YA_ENCONTRADA, FUERA_DE_LISTA, NO_EXISTE } as const;
export const HECHOS_CO = { PALABRA_ENCONTRADA } as const;
export const MOTIVOS_CO = { COMPLETA: "completa" } as const;

// disciplinas/constructor/reglas.ts
export interface EstadoConstructor {
  letras: readonly string[]; central: string;
  lista: ReadonlySet<string>; fueraDeLista: ReadonlySet<string>;
  encontradas: readonly string[]; largoMinimo: number;
}
export function crearConstructor(): ReglasDisciplina<EstadoConstructor>;
// versionReglasActual 1, versionPuntuacionActual 1, huella {1: ESQUEMA_1.constructor}
// Sin verificarEntorno. Sin parámetro de léxico.

// Vista pública
{ letras: string[]; central: string; encontradas: string[];
  progreso: { encontradas: number; total: number } }
// Vista completa: lo mismo + { pendientes: string[] }
```

No se modifica la interfaz `ReglasDisciplina`, el núcleo ni `ESQUEMA_1`.

## 4. Archivos

| Archivo | Acción |
|---|---|
| `docs/e2-enmiendas-e3.4.md` | **Nuevo**, en un commit de documentación aparte. Contiene las enmiendas O-1 a O-n con las decisiones aprobadas |
| `packages/engine/src/disciplinas/constructor/{index,codigos,validacion,reglas,vista}.ts` | Nuevos |
| `packages/engine/test/ayuda-co.ts` | Nuevo. Panel inventado con lista, fueraDeLista (incluye un enclítico y una "bloqueada") y helpers |
| `packages/engine/test/constructor.test.ts` | Nuevo. CO-1 a CO-24 |
| `packages/engine/test/dependencias.test.ts` | +2 líneas: `"disciplinas/constructor": ["nucleo", "texto", "contenido/huella"]` |
| `docs/revision/informe-e3.4.md` | Nuevo, al entregar |

**No se tocan** el núcleo, `contenido/huella`, `lexico`, `texto`, Palabra oculta, Conexiones, `package.json`, `data/` ni `content/`. **Si se aprueba DCO-1 opción A, tampoco se tocan** `content/schema/types.ts` ni el validador de E1.

## 5. Pruebas CO y criterios de aceptación

Las pruebas CO-1 a CO-12 son las de E2 §5.4. CO-13 a CO-24 se agregan ahora.

| Id | Caso |
|---|---|
| CO-1 | Cada código y cada precedencia del orden de §2.3: `ab` con letra fuera y sin central da `MUY_CORTA`; una palabra sin central y con letra fuera da `FALTA_CENTRAL`; una repetida que además está fuera de lista da `YA_ENCONTRADA`; etc. |
| CO-2 | `FUERA_DE_LISTA`: rechazo sin evento, la secuencia no avanza, no entra en encontradas ni en el progreso y no cambia ningún contador |
| CO-3 | Un enclítico formable con el panel (`apalealo` en el panel de prueba) da `FUERA_DE_LISTA` (D11) y nunca aparece en encontradas |
| CO-4 | Una repetida con y sin tilde, en mayúsculas o con espacios en los bordes da `YA_ENCONTRADA` |
| CO-5 | Encontrar todas da la finalizadora `completa`: el envío y el fin son consecutivos y tienen el mismo `en` (P-8) |
| CO-6 | La vista pública nunca incluye pendientes: se revisan todas sus cadenas en cada paso, durante la partida y al terminar por `completa` y por tiempo |
| CO-7 | `progreso.total` es igual al tamaño de `lista` y `encontradas` sube de 1 en 1 |
| CO-8 | 200 envíos inválidos seguidos de todos los tipos dejan la partida idéntica y sin eventos |
| CO-9 | Da `ERROR_CONTENIDO` cada regla de §2.1: panel de 6 u 8 letras; letra repetida; letra de dos caracteres, en mayúscula o con tilde; central fuera del panel; palabra en los dos conjuntos; palabra sin central; palabra con letra fuera; palabra de 3 letras; palabra no normalizada; lista vacía; campo extra. Con `fueraDeLista` vacío el contenido es válido |
| CO-10 | La clasificación coincide con la fila Constructor de §1.5: rechazos de tipo 1, encontrada no última de tipo 3 y última de tipo 4 |
| CO-11 | Replay de partidas completas y por tiempo. Una "encontrada" alterada a una palabra fuera de la lista da `EVENTO_NO_VALIDO`. Una encontrada duplicada en los eventos da `EVENTO_NO_VALIDO`. La última sin su fin da `CIERRE_FALTANTE`. `largoMinimo` 3 o 5 da `CONTEXTO_INCOHERENTE` |
| CO-12 | La huella cambia si cambia la central, una letra, el orden del panel, la lista o `fueraDeLista`. No cambia si se reordenan `lista` o `fueraDeLista` |
| CO-13 | Normalización: `pápa` encuentra `papa`; una entrada en NFD equivale a NFC; la diéresis se ignora; un panel con ñ distingue `nino` de `niño`; un panel sin ñ rechaza `niño` con `LETRA_FUERA` |
| CO-14 | La central repetida (`papa`) y otras letras repetidas se aceptan |
| CO-15 | Límites de largo: 3 letras da `MUY_CORTA`; 4 es el mínimo aceptado; el vacío y los espacios solos dan `MUY_CORTA`; una palabra de 7 letras o más de la lista se acepta; una entrada de 1000 caracteres se rechaza sin evento |
| CO-16 | Un espacio interno, un guion o un dígito dan `LETRA_FUERA` |
| CO-17 | `ACCION_INVALIDA`: la acción no es un objeto, no tiene `palabra`, `palabra` no es una cadena o hay campos extra |
| CO-18 | **Bloqueada** (excluida de E1 incluida en `fueraDeLista`, si se aprueba DCO-2): da exactamente el mismo resultado y la misma vista que cualquier otra fuera de lista. No se puede distinguir |
| CO-19 | Una palabra formable que no está en ningún conjunto da `NO_EXISTE` |
| CO-20 | Tiempo: una acción en `venceEn` o después la rechaza el núcleo; `sincronizar` cierra con `tiempo`; la vista vencida marca `cierrePendiente`; las encontradas se conservan |
| CO-21 | Práctica: tiene los mismos parámetros oficiales y la misma vista que la diaria (según DCO-3). Una partida de práctica presentada como diaria da `CONTENIDO_DISTINTO` |
| CO-22 | **Propiedades.** 500 partidas con semilla fija, con envíos mezclados: de la lista, fuera de lista, inexistentes, repetidos, cortos, con tilde y con letra fuera. Invariantes: replay igual a `aplicar`; los rechazos no cambian nada; encontradas ⊂ lista sin repetidos; el progreso no baja; la vista pública no filtra nada. Se exigen al menos 10 partidas de cada final: `completa`, por tiempo y en curso |
| CO-23 | La vista completa incluye `pendientes` y su unión con `encontradas` es igual a la lista. La vista pública no incluye `fueraDeLista` ni su tamaño, en ninguna clave |
| CO-24 | **Exhaustiva:** ninguna palabra de `fueraDeLista` se puede volver encontrada en ningún estado, y toda palabra de `lista` se puede encontrar. Es una verificación técnica, no editorial (igual que CX-24) |

**Criterios de aceptación:**
1. CO-1 a CO-24 aprueban.
2. **Las 129 pruebas actuales no cambian de estado.** Se verifica por nombre, con y sin `data/dicc.tsv`. Lo esperado es 153 / 0 / 0 con diccionario y 151 / 2 / 0 sin él.
3. NU-11 aprueba con la fila nueva.
4. `tsc` en modo estricto no da errores.
5. CI pasa en Linux y en Windows.
6. El reporte del validador sobre la muestra del 04/01 es idéntico al de ahora.
7. No hay dependencias nuevas.

## 6. Dependencias y riesgos

- **Dependencias:** solo depende de E3.1. No necesita E3.2 ni E3.3, aunque reutiliza su patrón. No agrega paquetes.
- **R-1, `fueraDeLista` incompleto.** Si el adaptador omite una palabra que existe, el jugador recibe `NO_EXISTE` aunque la palabra exista. Para el jugador es un error visible y molesto (probable que pase si el diccionario cambia y no se regenera). Mitigación: E3.8 calcula el conjunto con la misma función que E1 (`posibles` en `validator.ts:246`) y una prueba compara las dos.
- **R-2, enclíticos u otras palabras raras en la lista.** El motor puntúa lo que reciba. La garantía es editorial (E1, umbral 3,6 y revisión manual) más la condición de que el adaptador copie `soluciones` y nunca las derive del diccionario.
- **R-3, tamaño.** En la muestra, `fueraDeLista` tendría **289 palabras**, unos 2,5 KB (lo medí con `data/dicc.tsv`). 128 terminan en -lo, -la, -le, -me, -te, -se o -nos; muchas, aunque no todas, son enclíticos. Ese tamaño es aceptable para el navegador.
- **R-4, licencia.** `fueraDeLista` es un derivado de RLA-ES y tiene el mismo tratamiento que el diccionario (E2 §1.6). No contiene nada de wordfreq.
- **L-1, tildes al mostrar.** `lista` está normalizada, tanto en E1 como en el esquema 1. Por eso las encontradas se muestran sin tilde: `camion` en lugar de `camión`. Hoy el sistema no guarda la forma con tilde en ningún lado: Palabra oculta tiene `mostrar` y Constructor no. **No lo cambio**, porque implicaría modificar E1 o el esquema 1. En la muestra del 04/01 casi no se nota: la única ambigua es `papa`, que también podría leerse como `papá`. Queda como tema para E3.8 o para una revisión de E1.

## 7. Contradicciones detectadas

| # | Dónde | Contradicción | Propuesta |
|---|---|---|---|
| K-1 | E2 §7, fila E3.4 de la hoja de ruta | Dice que E3.4 agrega el conjunto fuera de lista «al formato de contenido» y que toca `content/schema/types.ts` y el validador. Eso modifica E1, y no lo pediste para esta etapa. Además, guardar en git una lista derivada del diccionario choca con mantener el diccionario derivado fuera de git | Lo decidís en DCO-1 |
| K-2 | E2 §2.3, «Vista: … en competitivo» | Deja abierto qué pasa en práctica. En Conexiones (DC-5) decidiste que la práctica se ve igual que la diaria | Lo decidís en DCO-3 |
| K-3 | E2 §2.3 frente al formato de E1 | E1 tiene `excluidas`, pero E2 no dice qué responde el juego ante una de ellas | Lo decidís en DCO-2 |

No encontré contradicciones con E3.1, E3.2 ni E3.3.

## 8. Decisiones que necesito antes de implementar

**DCO-1. ¿De dónde sale `fueraDeLista`?**
- **A (recomendada):** E1 no cambia. El adaptador de E3.8 calcula `fueraDeLista` a partir del diccionario cuando arma la definición. E3.4 solo implementa el motor, que recibe el esquema 1 tal como está. Así se corrige la fila de la hoja de ruta (K-1) con una enmienda.
  - A favor: no se modifica E1, no se duplican en git datos derivados del diccionario y el conjunto no queda viejo si el diccionario cambia.
  - En contra: hasta E3.8, la muestra del 04/01 no se puede jugar en el motor. Lo mismo pasa hoy con Conexiones, por `ordenGrilla`.
- **B:** se agrega `fuera_de_lista` al payload de E1 y el validador verifica que coincida con el diccionario. Esto modifica E1, va en un commit separado, cambia los tipos y agrega pruebas. Además, el campo hay que regenerarlo en cada día publicado cuando cambie el diccionario.

**DCO-2. ¿Qué responde el juego ante una palabra excluida a propósito ("bloqueada", por ejemplo `pito`, `pepe` o `piola`)?**
- **A (recomendada):** se incluye en `fueraDeLista` y responde «Existe, pero no está en la lista de hoy». Es verdad, no revela el motivo editorial, y un jugador rioplatense que escribe `piola` no recibe un falso «no existe».
- **B:** `NO_EXISTE`. Es falso, porque la palabra existe, y contradice el espíritu de D10.
- **C:** un código propio, `BLOQUEADA`. Filtra información editorial y necesitaría cambiar el esquema 1. No lo recomiendo.

**DCO-3. ¿Qué se ve al terminar una partida de práctica?**
- **A (recomendada):** lo mismo que en la diaria: nunca las pendientes. Es coherente con DC-5 y evita que la práctica revele la solución de un panel que podría reutilizarse.
- **B:** en práctica, al terminar, se muestran las pendientes. Sería la primera diferencia de visibilidad entre contextos y requiere una enmienda de R-3 en la vista.

Todo lo demás de §2 son decisiones técnicas que se derivan de E2 y no cambian reglas editoriales: el paso 0 `ACCION_INVALIDA`, que no haya largo máximo, la ausencia de `letrasPermitidas`, la verificación de 20-30 a cargo de E1 y no del motor, y que el mínimo de 4 del contenido use una constante. Si alguna te parece una decisión de diseño, decímelo y la paso a la lista de arriba.
