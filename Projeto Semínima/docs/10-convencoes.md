# 10 — Convenções do Projeto

## Estrutura de pastas (alvo)
```
seminima/                    # pasta local: "Projeto Semínima"
├── CLAUDE.md
├── README.md
├── docs/                    # esta documentação
│   ├── adr/
│   └── retros/              # uma nota de retrospectiva por sprint
├── content/                 # lições e exercícios (dados)
│   ├── lessons/
│   ├── instruments/         # definições de instrumentos (JSON)
│   └── strings/pt-BR.json   # textos da interface
├── src/
│   ├── core/                # teoria musical (TS puro)
│   │   ├── pitch/ interval/ scale/ chord/ harmony/ instrument/ fretboard/
│   ├── exercises/           # motor e tipos de exercício
│   ├── lessons/             # carregador de currículo
│   ├── audio/               # AudioEngine
│   ├── progress/            # persistência
│   ├── platform/            # PlatformServices: web/, desktop/, memory/ (testes)
│   └── ui/                  # componentes React, páginas
├── desktop/                 # (R3) shell desktop: processo principal, ponte (preload), empacotamento
├── tests/
│   ├── integration/
│   └── e2e/
├── public/                  # ícones, manifest PWA
└── package.json
```
Testes unitários ficam ao lado do código: `scale.ts` e `scale.test.ts`.

## Nome do projeto
O nome **Semínima** é provisório. Em identificadores técnicos (repositório, pacote, bundle id) usar o slug sem acento `seminima`. Centralizar o nome de exibição em um único arquivo de configuração (`src/config/app.ts`) e nos textos em `content/strings/`, para que uma troca de nome seja uma mudança pequena.

## Código
- **Idioma:** código, nomes e comentários técnicos em **inglês**; interface e documentação em **português**.
- TypeScript `strict`; evitar `any`; preferir tipos e funções puras no `core/`.
- Nomes de arquivos em `kebab-case`; tipos/classes em `PascalCase`; funções/variáveis em `camelCase`.
- Funções pequenas, com um propósito. Imutabilidade por padrão.
- Sem números mágicos: usar constantes nomeadas (ex.: `SEMITONES_PER_OCTAVE = 12`).
- Erros do domínio com tipos próprios (ex.: `InvalidNoteError`), não strings soltas.
- Logs: usar um módulo `logger` (níveis `debug/info/warn/error`); sem `console.log` solto no código final.

## Git
- Branch principal: `main` (protegida; só entra via PR com CI verde).
- Branches: `feat/US-103-scales`, `fix/...`, `docs/...`, `chore/...`.
- **Commits** seguindo Conventional Commits em inglês: `feat(core): add major scale generation`, `test(core): cover enharmonic spelling`, `docs: add ADR-0007`.
- Uma história por branch/PR; PRs pequenos.
- Descrição do PR: história relacionada, o que mudou, como testar.

## CI/CD
- A cada PR: instalar, checar tipos, lint, testes. A cada merge na `main`: build e deploy estático.

## Revisão
Mesmo trabalhando sozinho, abrir PR e revisar o próprio diff antes de mesclar (hábito de engenharia). Quando o Claude Code implementar, revisar com atenção: regras musicais, arquitetura (dependências entre camadas) e testes.

## Documentação viva
- Mudou comportamento → atualizar backlog/arquitetura no mesmo PR.
- Nova decisão → novo ADR.
- Fim de sprint → nota em `docs/retros/AAAA-MM-DD-sprint-N.md` (o que foi bem, o que melhorar, uma ação).

## Dependências
- Preferir poucas e maduras. Antes de adicionar uma, registrar motivo (e licença) na descrição do PR ou em um ADR se for relevante.

## Conteúdo e direitos autorais (repositório público)
- Não versionar tablaturas, partituras, arquivos Guitar Pro/MusicXML nem áudios de músicas protegidas.
- Exercícios e lições são originais ou de domínio público. Arquivos de exemplo para testar leitura de tab/partitura são criados por nós.
- Nada de dados pessoais, chaves ou tokens no repositório ou nos documentos.
- Licença do repositório: ver ADR-0009 (em aberto).

## Acompanhamento no GitHub
- **GitHub Projects** ligado ao repositório. Uma issue por história, com o ID no título (`US-103 Escalas`).
- PR referencia a issue (`Closes #N`). Rótulos: release (`R1`...) e épico (`E1`...).
- Colunas: Backlog, Pronto, Em andamento, Em revisão, Feito.
