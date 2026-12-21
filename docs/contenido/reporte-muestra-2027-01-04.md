# Reporte del validador editorial

| id | disciplina | estado | fecha | errores | avisos |
|---|---|---|---|---|---|
| cx-0001 | conexiones | en-revision | 2027-01-04 | ✅ | 0 |
| co-0001 | constructor | en-revision | 2027-01-04 | ✅ | 2 |
| cr-0001 | contrarreloj | en-revision | 2027-01-04 | ✅ | 0 |
| po-0001 | palabra-oculta | en-revision | 2027-01-04 | ✅ | 1 |

## Hallazgos

- **AVISO** `co-0001`: 27 palabras entre 3.1 y 3.6 para revisión manual: pileta, opto, paleta, topo, patata, pleito, popa, pillo, opio, pepa, apta, papeleo, pela, apatia, peleo, papal, pilla, pita, papeleta, opta, apela, paella, tape, pope, tapete, apio, pele
- **AVISO** `co-0001`: 282 palabras existen pero no están en la lista (el juego responde "Existe, pero no está en la lista de hoy"); además hay 7 excluidas a propósito
- **AVISO** `po-0001`: no se puede verificar la no repetición en 365 días: no hay historial de palabras usadas
- **AVISO** `colchon`: hay 0 días futuros programados con las 4 disciplinas; el mínimo es 14
