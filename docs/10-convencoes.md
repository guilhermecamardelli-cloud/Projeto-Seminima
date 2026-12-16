# 10 — Convenções do Projeto

## Estrutura de pastas (alvo)
```
seminima/                    # pasta local: "Projeto Semínima"
├── CLAUDE.md
├── README.md
├── docs/                    # esta documentação
│   ├── adr/
│   └── retros/              # uma nota de retrospectiva por sprint
├── LICENSE                  # MIT, só para o código (ADR-0009)
├── .github/workflows/       # CI e deploy no GitHub Pages (ADR-0010)
├── content/                 # lições e exercícios (dados); licença em aberto (ADR-0009)
│   ├── lessons/             # uma lição por JSON, o texto em markdown/, os módulos em modules.json
│   ├── instruments/         # definições de instrumentos (JSON)
│   ├── voicings/            # digitações de acordes, curadas à mão (JSON)
│   ├── progressions/        # progressões da base de acompanhamento (JSON, US-404)
│   ├── practice/            # exercícios da aba Praticar, até as lições existirem (JSON)
│   └── strings/pt-BR.json   # textos da interface
├── src/
│   ├── config/              # app.ts (nome de exibição e identificadores), version.ts (versão do build) e web-manifest.ts (instalação)
│   ├── core/                # teoria musical (TS puro)
│   │   ├── pitch/ notation/ interval/ rhythm/ scale/ chord/ harmony/ instrument/ fretboard/
│   ├── exercises/           # motor e tipos de exercício
│   ├── lessons/             # carregador de currículo
│   ├── audio/               # AudioEngine
│   ├── progress/            # persistência
│   ├── platform/            # PlatformServices: web/, desktop/ (US-1104), memory/ (testes)
│   └── ui/                  # componentes React, páginas
├── desktop/                 # app desktop (R3): processo principal do Electron e assinatura ad hoc; instalador em electron-builder.yml
├── tests/
│   ├── integration/
│   └── e2e/
├── public/                  # favicon e ícones do app (os PNG saem de icons/icon.svg)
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
- Estilos: CSS Modules ao lado do componente (`fretboard.module.css`); cores, fontes e elementos comuns em `src/ui/base.css`, como variáveis de cada visual. Regras de um visual só ficam sob `[data-theme='measure']` ou `[data-theme='wood']`. Todo componente novo é conferido nos dois. Fontes: Inter Tight e Bricolage Grotesque, licença OFL, pelo Fontsource.
- Logs: usar um módulo `logger` (níveis `debug/info/warn/error`); sem `console.log` solto no código final.

## Git
- Branch principal: `main` (protegida; só entra via PR com CI verde).
- Branches: `feat/US-103-scales`, `fix/...`, `docs/...`, `chore/...`.
- **Commits** seguindo Conventional Commits em inglês: `feat(core): add major scale generation`, `test(core): cover enharmonic spelling`, `docs: add ADR-0007`.
- Uma história por branch/PR; PRs pequenos.
- Descrição do PR: história relacionada, o que mudou, como testar.

## CI/CD
- A cada PR: instalar, checar tipos, lint, formatação, teste de arquitetura, testes com cobertura e build. A cada merge na `main`: as mesmas checagens, depois o build do site (`Build for GitHub Pages`) e, em outro job, a publicação (`Deploy to GitHub Pages`, ADR-0010). Se só a publicação falhar, basta repetir os jobs que falharam: o pacote do site já existe e não é enviado de novo. Workflow: `.github/workflows/ci.yml`.

## Comandos
| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm run preview` | Build de produção e servidor para conferir o build |
| `npm test` / `npm run test:watch` | Testes (unidade em ambiente Node; `src/ui/` em jsdom; outro teste que precise do navegador declara `// @vitest-environment jsdom` no topo) |
| `npm run coverage` | Testes com cobertura; falha abaixo de 90% em `src/core/` e 70% no resto |
| `npm run lint` / `npm run typecheck` | ESLint e checagem de tipos |
| `npm run format` / `npm run format:check` | Prettier (código; os `.md` ficam de fora) |
| `npm run arch` | Teste de arquitetura (dependency-cruiser, regras em `.dependency-cruiser.cjs`) |
| `npm run e2e` | Testes de ponta a ponta com o Playwright (`tests/e2e/`), contra o build servido pelo `vite preview`; na primeira vez, `npx playwright install chromium` |
| `npm run desktop` / `npm run desktop:dist` | Abre o app desktop (Electron) com o build atual / cria o instalador do sistema em `release/` (US-1102) |
| `npm run check` | Tudo o que o CI checa: tipos, lint, formatação, arquitetura, testes com cobertura e os de ponta a ponta |

## Regras automáticas de arquitetura
- **dependency-cruiser** (`npm run arch`): `core` não importa nada de fora (nem pacotes npm; só os testes dele podem importar o Vitest); `exercises`, `lessons` e `audio` só importam `core`; `progress` importa `core` e `platform`; só o ponto de entrada (`src/main.tsx`) e os testes importam uma implementação de `platform/` (`web/`, `desktop/`), e `memory/` é só para testes; módulos do shell (Electron, Tauri) só em `src/platform/desktop/`; nada abaixo da `ui` importa a `ui`; sem ciclos; código da aplicação não importa testes nem `devDependencies`.
- **ESLint**: `localStorage`, `sessionStorage` e `indexedDB` só em `src/platform/web/`, também por `window`, `globalThis` ou `self`; `window.electron` e `window.__TAURI__` proibidos fora de `platform/`; `console` proibido (usar o `logger`, quando existir).

## Revisão
Mesmo trabalhando sozinho, abrir PR e revisar o próprio diff antes de mesclar (hábito de engenharia). Quando o Claude Code implementar, revisar com atenção: regras musicais, arquitetura (dependências entre camadas) e testes. Cada PR de história traz uma seção **"Para ler com calma"** com os 2 ou 3 trechos de código que mais valem a leitura (decisão 32).

## Antes de começar uma história
Conferir se o site publicado responde, se o repositório está público e se a `main` está protegida. Um repositório privado desliga o Pages e a proteção sem avisar (retrospectiva do Sprint 2).

## Documentação viva
- Mudou comportamento → atualizar backlog/arquitetura no mesmo PR.
- A implementação vai se afastar do que um documento diz (arquitetura, roadmap, critério de aceite) → perguntar ao PO antes de seguir, não só avisar no PR (retrospectiva do Sprint 5).
- Nova decisão → novo ADR.
- Fim de sprint → nota em `docs/retros/AAAA-MM-DD-sprint-N.md` (o que foi bem, o que melhorar, uma ação).

## Dependências
- Preferir poucas e maduras. Antes de adicionar uma, registrar motivo (e licença) na descrição do PR ou em um ADR se for relevante.

## Conteúdo e direitos autorais (repositório público)
- Não versionar tablaturas, partituras, arquivos Guitar Pro/MusicXML nem áudios de músicas protegidas.
- Exercícios e lições são originais ou de domínio público. Arquivos de exemplo para testar leitura de tab/partitura são criados por nós.
- Nada de dados pessoais, chaves ou tokens no repositório ou nos documentos.
- Licença: **código sob MIT**; o conteúdo de `content/` ainda não tem licença e, até a decisão, fica com todos os direitos reservados (ADR-0009).

## Acompanhamento no GitHub
- **GitHub Projects** ligado ao repositório. Uma issue por história, com o ID no título (`US-103 Escalas`).
- PR referencia a issue (`Closes #N`). Rótulos: release (`R1`...) e épico (`E1`...).
- Colunas: Backlog, Pronto, Em andamento, Em revisão, Feito.
