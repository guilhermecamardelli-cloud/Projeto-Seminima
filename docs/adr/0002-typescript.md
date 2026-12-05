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

## Complemento (2026-12-04): ferramentas de apoio
Os outros documentos já contavam com estas ferramentas; o registro fica aqui para a stack estar num lugar só.

| Ferramenta | Para quê | Onde é citada |
|---|---|---|
| **Testing Library** (`@testing-library/react`) | Testes de componente da `ui/` sobre o Vitest | `09-plano-testes.md` |
| **Playwright** | E2E leve do fluxo principal no navegador | `09-plano-testes.md` |
| **Zod** | Validação por esquema do conteúdo de `content/` e dos dados salvos (progresso) | ADR-0003, `06-arquitetura.md` |
| **dependency-cruiser** | Teste de arquitetura: proíbe imports que quebram as camadas e acesso a APIs de plataforma fora de `platform/` | `06-arquitetura.md`, `09-plano-testes.md` |

Antes de adotar cada uma, conferir a licença vigente (ADR-0009). Trocar uma delas por equivalente não exige ADR novo, só atualizar esta tabela.
