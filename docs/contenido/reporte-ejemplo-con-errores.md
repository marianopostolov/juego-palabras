# Reporte del validador editorial

| id | disciplina | estado | fecha | errores | avisos |
|---|---|---|---|---|---|
| po-9001 | palabra-oculta | aprobado | — | ❌ 4 | 0 |
| co-9001 | constructor | borrador | — | ❌ 3 | 1 |
| cr-9001 | contrarreloj | borrador | — | ❌ 2 | 1 |

## Hallazgos

- **ERROR** `po-9001`: transición no permitida: borrador → aprobado
- **ERROR** `po-9001`: "claude" no puede aprobar: la aprobación es humana
- **ERROR** `po-9001`: está "aprobado" sin una revisión humana aprobada
- **ERROR** `po-9001`: "cortes" tiene varias formas (cortes / cortés): ambigua al mostrar
- **ERROR** `co-9001`: "tela" no lleva la letra central "p"
- **ERROR** `co-9001`: 5 soluciones, fuera de 15-40
- **ERROR** `co-9001`: palabras frecuentes posibles sin decidir (incluir o excluir con motivo): apetito, apolo, apto, etapa, opio, opto, pala, paleta, palo, papa, pata, patata, patio, pato, pelea, pelota, pepe, pete, piel, pila, pileta, pillo, piloto, piola, pipa, pito, plato, pleito, poeta, polla, pollo, polo, popa, tapa, tapia, tipa, tope, topo
- **AVISO** `co-9001`: 311 palabras válidas del diccionario no están en la lista: definir qué responde el juego si alguien las escribe
- **AVISO** `cr-9001`: 2 ejercicios: un jugador rápido podría quedarse sin ejercicios (mínimo 20)
- **ERROR** `cr-9001#1`: anagrama con otra solución frecuente: secuela
- **ERROR** `cr-9001#2`: la respuesta no está entre las opciones
