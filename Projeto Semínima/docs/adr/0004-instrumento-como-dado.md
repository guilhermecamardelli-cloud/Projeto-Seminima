# ADR-0004 — Instrumentos como dados sobre um modelo comum

- **Status:** Aceita
- **Data:** 2026-12-03

## Contexto
O produto deve suportar guitarra, violão, baixo e piano. As diferenças entre guitarra/violão/baixo são basicamente nº de cordas, afinação e nº de trastes. O piano muda a forma de representar posições.

## Alternativas
1. **Uma classe por instrumento**, com herança. Simples no começo, mas multiplica código e condicionais.
2. **Instrumento como dado** (`InstrumentDefinition`) e funções genéricas que operam sobre ele.

## Decisão
Adotar a opção 2. Instrumentos de trastes são definidos por dados (cordas, notas soltas, trastes). Instrumentos de teclado terão `family: "keyboard"` no mesmo contrato mínimo: **dada uma posição, devolver a nota; dada uma nota, listar as posições**. Comportamento específico é obtido por composição (ex.: estratégia de exibição), não por condicionais espalhadas.

## Consequências
- (+) Violão, baixo, afinações alternativas viram só dados (RNF-09).
- (+) O núcleo permanece testável e pequeno.
- (−) O piano pode exigir ajustes no contrato; por isso, rascunhar o modelo de teclado no papel já no R1.
