# Reporte del validador editorial

| id | disciplina | estado | fecha | errores | avisos |
|---|---|---|---|---|---|
| po-9001 | palabra-oculta | aprobado | — | ❌ 4 | 2 |
| co-9001 | constructor | borrador | — | ❌ 3 | 2 |
| cr-9001 | contrarreloj | borrador | — | ❌ 2 | 1 |

## Hallazgos

- **ERROR** `po-9001`: transición no permitida: borrador → aprobado
- **ERROR** `po-9001`: "claude" no puede aprobar: la aprobación es humana
- **ERROR** `po-9001`: está "aprobado" sin una revisión humana aprobada
- **AVISO** `po-9001`: sin fecha: la no repetición se verifica de nuevo al programarlo
- **AVISO** `po-9001`: no se puede verificar la no repetición en 365 días: no hay historial de palabras usadas
- **ERROR** `po-9001`: "cortes" tiene varias formas (cortes / cortés): ambigua al mostrar
- **ERROR** `co-9001`: "tela" no lleva la letra central "p"
- **ERROR** `co-9001`: 5 soluciones, fuera del rango admitido 15-40
- **ERROR** `co-9001`: palabras frecuentes posibles sin decidir (incluir o excluir con motivo): apetito, apolo, apto, etapa, pala, palo, papa, pata, patio, pato, pelea, pelota, pepe, pete, piel, pila, piloto, piola, pipa, pito, plato, poeta, polla, pollo, polo, tapa, tapia, tope
- **AVISO** `co-9001`: 28 palabras entre 3.1 y 3.6 para revisión manual: pileta, opto, paleta, topo, patata, pleito, popa, pillo, tipa, opio, pepa, apta, papeleo, pela, apatia, peleo, papal, pilla, pita, papeleta, opta, apela, paella, tape, pope, tapete, apio, pele
- **AVISO** `co-9001`: 311 palabras existen pero no están en la lista (el juego responde "Existe, pero no está en la lista de hoy"); además hay 0 excluidas a propósito
- **AVISO** `cr-9001`: 2 ejercicios: un jugador rápido podría quedarse sin ejercicios (mínimo 20)
- **ERROR** `cr-9001#1`: anagrama con otra solución frecuente: secuela
- **ERROR** `cr-9001#2`: la respuesta no está entre las opciones
- **AVISO** `colchon`: hay 0 días futuros programados con las 4 disciplinas; el mínimo es 14
