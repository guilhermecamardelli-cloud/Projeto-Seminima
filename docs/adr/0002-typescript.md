# ADR-0002 — Linguagem e ferramentas: TypeScript (strict) + Vite + React + Vitest

- **Status:** Aceita
- **Data:** 2026-12-03

## Contexto
O domínio (teoria musical) tem muitos conceitos com regras estritas (nota, intervalo, escala). Erros de tipo são fáceis de cometer (ex.: misturar número MIDI com grau). O autor está aprendendo OOP e quer praticar modelagem.

## Decisão
- **TypeScript em modo `strict`** em todo o projeto.
- **Vite** como build/dev server.
- **React** para a interface.
- **Vitest** para testes; **ESLint + Prettier** para qualidade.

## Justificativa
- Tipos expressam o domínio e evitam classes inteiras de bugs.
- Vite é rápido e simples; Vitest usa a mesma configuração.
- React tem o ecossistema mais amplo e é requisito frequente de vagas (alinhado ao objetivo de carreira do autor).

## Consequências
- (+) Domínio bem modelado; refatoração segura.
- (−) Curva de aprendizado de TS e React; mitigada por começar pelo `core/`, que é TS puro.
