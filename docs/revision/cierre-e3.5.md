# Cierre de E3.5: Contrarreloj

**Aprobación:** Mariano aprobó formalmente E3.5 el 2026-12-23, sobre `de57f9a` (`44973e3`, `504cdbc` y `de57f9a`).
La única observación pendiente era D-2; queda resuelta con la aclaración T-10. Sin cambios de código, pruebas ni contratos.

## T-10. Sobre de la acción y carga de la disciplina (aclara E2 §1.4 y T-4)

La validación de una acción tiene dos capas, en este orden:

1. **Sobre (núcleo).** `aplicar` exige un objeto con `secuencia` igual a la cantidad de eventos de la partida.
   Si la entrada no es un objeto, no trae `secuencia` o la trae con otro valor, rechaza con `SECUENCIA_INVALIDA`
   sin llamar a la disciplina. Este chequeo va después de `NO_INICIADA`, del cierre por tiempo y de
   `PARTIDA_TERMINADA`, y antes de `TIEMPO_INVALIDO`.
2. **Carga (disciplina).** El núcleo quita `secuencia` y entrega el resto a `evaluar`. T-4 (y O-4, y las tablas
   equivalentes de Palabra oculta y Conexiones) regula solo esa carga: en Contrarreloj, exactamente
   `{ indice, respuesta }`. Si no lo es, da `ACCION_INVALIDA`.

Por `aplicar`, la carga siempre es un objeto. La disciplina igual rechaza con `ACCION_INVALIDA` cualquier carga
que no lo sea, porque `reconstruir` le pasa el `datos.accion` de cada evento guardado: un evento manipulado con una
acción que no es un objeto da `EVENTO_NO_VALIDO` («las reglas la rechazan: ACCION_INVALIDA»).

**Corrección del informe de E3.5 (D-2):** donde dice que esa acción «no llega a la disciplina», vale para `aplicar`,
no para `reconstruir`.

- **Lo que prueba CR-16:** llama a `evaluar` directamente con cargas que no son objetos (`null`, un número, una
  cadena y una lista) y comprueba que da `ACCION_INVALIDA`. No es una prueba de integración del replay:
  no pasa por `reconstruir`.
- **Lo que confirmó una verificación aparte:** un script ejecutado fuera del repositorio el 2026-12-23, sobre
  `de57f9a`, alteró el `datos.accion` de un evento guardado con esos cuatro valores. En los cuatro casos,
  `reconstruir` dio `EVENTO_NO_VALIDO` con el motivo «las reglas la rechazan: ACCION_INVALIDA». Esa verificación
  no forma parte de la batería de pruebas.
