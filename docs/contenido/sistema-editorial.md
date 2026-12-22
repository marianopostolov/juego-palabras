# Sistema editorial de contenidos

**Versión:** 0.1 · **Fecha:** 2026-12-19 · **Estado:** para revisión de Mariano.

El objetivo es no improvisar nunca el desafío del día. Cada desafío pasa por carga, validación automática, revisión humana, aprobación y programación, y el sistema impide saltear pasos.

## 1. Ciclo de vida

```
 borrador ──▶ en-revision ──▶ aprobado ──▶ programado ──▶ usado
    ▲    (validador OK)  │   (persona)  │   (fecha UTC)
    └──── cambios ◀──────┴──────────────┘
 cualquier estado activo ──▶ rechazado (con motivo)
```

| Estado | Quién lo pone | Condición |
|---|---|---|
| borrador | Claude o una persona | Ninguna |
| en-revision | Validador | Cero errores automáticos |
| aprobado | **Solo una persona** | Revisión con checklist completo; el validador rechaza una aprobación hecha por "claude" o "validador" |
| programado | Persona | Estar aprobado, tener fecha UTC y que la fecha tenga las 4 disciplinas |
| usado | Automático (después de la fecha) | No se reutiliza en competitivo; pasa al Archivo |
| rechazado | Persona | Motivo escrito |

Las transiciones válidas están en `content/schema/types.ts` y el validador rechaza cualquier otra.

## 2. Dónde vive el contenido

- **E1 a E5 (sin servidor):** un archivo JSON por desafío en `content/dias/AAAA-MM-DD/`. Aprobar = registrar tu revisión en el archivo. La página de revisión con botones llega en E4, como pantalla solo para editores dentro del prototipo.
- **E6 en adelante:** las mismas estructuras y estados pasan a tablas de Postgres, con un panel de revisión. No cambia nada conceptual.

## 3. Formato

Cada desafío tiene un sobre común (id, disciplina, estado, fecha, autoría, historial, revisiones, notas) y un `payload` propio de su disciplina. El esquema completo está en `content/schema/types.ts`. Decisiones de formato:

- **Conexiones exige declarar señuelos:** qué palabras podrían confundir y por qué no pertenecen a otro grupo. Una máquina no puede probar que no hay ambigüedad, pero sí puede obligar al editor a pensarlo por escrito.
- **El Constructor exige una lista cerrada y completa:** toda palabra frecuente que se pueda formar tiene que estar en la lista o en "excluidas" con un motivo (vulgar, nombre propio, regionalismo, coloquial). El validador la calcula y no deja pasar ninguna sin decidir.
- **El Contrarreloj tiene la dificultad ordenada** y una cantidad mínima de ejercicios, para que un jugador rápido no se quede sin ejercicios a mitad del minuto.

## 4. Validador automático

`tools/content/validate.ts` revisa:

| Disciplina | Errores (bloquean) | Avisos (decide una persona) |
|---|---|---|
| Todas | Campos faltantes, transición inválida, aprobación no humana, estado distinto del historial, programado o usado sin fecha, fecha inválida, fecha distinta de la carpeta, programado con fecha pasada, usado con fecha futura, **id duplicado**, fecha sin las 4 disciplinas | Fecha pasada en un desafío que nunca se programó; **colchón de días programados menor al mínimo** (nunca bloquea) |
| Palabra oculta | No normalizada, largo fuera de 4-7, no está en el diccionario, poco frecuente, varias formas con tilde, bloqueada, **repetida a menos de 365 días** de otra usada o programada | **No se puede verificar la repetición** por falta de historial (o historial parcial: cuántos días faltan); coincidencias de un desafío sin fecha |
| Conexiones | No son 4×4, palabras repetidas, niveles mal asignados, palabra bloqueada, **señuelo que no está en el tablero o sin justificación** | Sin señuelos declarados |
| Constructor | No son 7 letras, palabra sin la central o con letras de afuera, palabra inexistente o bloqueada, cantidad fuera del rango admitido 15-40, **palabras frecuentes sin decidir** | Fuera del objetivo editorial 20-30; palabras hasta 0,5 por debajo del umbral **para revisión manual**; cuántas existen fuera de la lista (aparte de las excluidas a propósito) |
| Contrarreloj | Anagrama que no corresponde, sin desordenar o con **otra solución frecuente**; respuesta fuera de las opciones; opciones repetidas | Pocos ejercicios; dificultad que baja; anagramas con soluciones raras alternativas |

Los umbrales están en `content/config.json`, no en el código.

**Prueba real:** el validador encontró un error mío en la muestra. Había escrito el anagrama de VENTANA como "LANAVET", que tiene una L y le falta una N. Lo corregí a "TANAVEN". Es exactamente el tipo de error humano que este sistema tiene que atajar.

## 5. Checklist de revisión humana

Lo que una persona tiene que confirmar antes de aprobar (queda registrado en `revisiones[].checklist`):

1. **inequivoco:** no hay otra respuesta razonable (Conexiones: ningún grupo alternativo completo).
2. **ortografia:** tildes y ñ correctas en lo que se muestra.
3. **panhispanico:** se entiende igual en España, México, Argentina y el resto; sin regionalismos fuertes.
4. **no_ofensivo:** sin dobles sentidos vulgares en ningún país grande.
5. **dificultad:** acorde a lo declarado.
6. **original:** definiciones y textos propios, no copiados.

## 6. Colchón y programación

- El validador **avisa** (no bloquea) si hay menos de `dias_de_colchon_minimo` (14) días futuros con las 4 disciplinas en estado "programado". Así se pueden validar muestras aisladas durante el desarrollo.
- Meta antes de E8: 60 días aprobados.
- Una palabra objetivo no se repite en 365 días (parámetro). Se compara contra `content/historial/registro.json` (palabras ya usadas en producción) y contra todo el contenido con fecha, antes o después. Si el registro no cubre los 365 días previos, el validador **avisa que no puede verificarlo**; no asume que no hay repetición. Hoy `desde` es `null` porque el juego no se lanzó.

## 7. Decisiones

Tomadas por Mariano (2026-12-21):
1. **Formas con pronombres pegados** ("dámelo", "llámame"): válidas como intento en Palabra oculta si el diccionario las reconoce; nunca como soluciones del Constructor.
2. **Palabra existente fuera de la lista del Constructor:** el juego responde «Existe, pero no está en la lista de hoy», sin puntos ni penalización. No se incorporan automáticamente.
3. **Umbral del Constructor:** 3,6 provisorio. No es una regla rígida: el objetivo editorial es de 20 a 30 soluciones frecuentes y accesibles, con revisión manual de las que quedan cerca del umbral.

Pendiente (texto original, conservado):
4. **Señuelos en Conexiones:** el brief prohíbe palabras que pertenezcan con justificación a dos categorías. Lo interpreto así: se permite que una palabra parezca de otro grupo (ORO y MERCURIO como metales) solo si ese grupo no se puede completar con cuatro palabras del tablero. Sin ningún señuelo, Conexiones queda mucho más fácil (probable). ¿Confirmás esa interpretación?

**Decisión 4, confirmada por Mariano (2026-12-22):**
- Un señuelo solo se incorpora si no permite formar un segundo grupo completo de cuatro con una justificación razonable.
- La dificultad tiene que surgir de la deducción, no de la confusión arbitraria.
- El editor garantiza que la solución sea inequívoca (checklist *inequívoco*). El motor solo garantiza que únicamente los cuatro grupos declarados se puedan resolver: no entiende el significado de las palabras.
- El validador marca como **error** un señuelo que no es una palabra del tablero (se compara tras normalizar) y un señuelo sin justificación (`podria_parecer` o `por_que_no` vacíos). La **ausencia** de señuelos sigue siendo un **aviso**.
