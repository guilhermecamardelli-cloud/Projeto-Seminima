# CLAUDE.md — Semínima (nome provisório)

Leia este arquivo primeiro. Ele resume o projeto e aponta para a documentação completa em `docs/`.

## O que é
App de aulas de guitarra, **web (PWA) e desktop** (mesma base de código), que ensina **teoria musical aplicada ao braço do instrumento**, com exercícios de prática e técnicas, do iniciante ao avançado. Usuário inicial: o próprio autor (Guilherme), guitarrista/violonista experiente que quer revisar a teoria desde o início. O projeto também é um exercício de estudo de arquitetura e engenharia de software: **a documentação e as decisões importam tanto quanto o código**.

## Papéis
- **Guilherme** = Product Owner e desenvolvedor-aprendiz. Decide prioridades e aprova decisões de arquitetura.
- **Claude Code** = time de desenvolvimento. Pode atuar como arquiteto (propõe desenho e ADRs), dev (implementa) e QA (testes). Em dúvida de produto ou arquitetura, **pergunte antes de decidir**.

## Stack (ver ADRs)
- TypeScript (modo `strict`), Vite, React.
- Vitest para testes. ESLint + Prettier.
- Web Audio API para som; Web MIDI (futuro) para teclado; afinador com YIN no aparelho (ADR-0012).
- Tablatura e partitura: alphaTab, isolada em `ui/score/` atrás de `ScoreRenderer` (ADR-0005).
- Persistência inicial: `localStorage`/IndexedDB. Sem backend no MVP.
- Web: PWA (ADR-0001) publicada no GitHub Pages (ADR-0010), instalável e offline com `vite-plugin-pwa` (ADR-0011).
- Ferramentas de apoio: Testing Library, Playwright, Zod e dependency-cruiser (ADR-0002).
- Licença: código MIT; conteúdo de `content/` ainda sem licença (ADR-0009).
- Desktop: a mesma aplicação web empacotada em um shell desktop (proposta: Electron; ver ADR-0007, decisão final após o spike SP-04). Alvos macOS e Windows, a partir do Release 3.

## Regras de arquitetura (inegociáveis)
1. **O núcleo de teoria musical (`src/core/`) é TypeScript puro**: sem React, sem DOM, sem Web Audio. Tudo nele deve ser testável com testes unitários.
2. **Instrumentos são dados, não código** (ADR-0004). Guitarra, violão, baixo e piano são configurações sobre o mesmo modelo. Não crie `if (instrumento === "guitarra")` espalhado.
3. **Conteúdo (lições, exercícios, progressões) fica em arquivos de dados** (JSON/Markdown em `content/`), não no código (ADR-0003).
4. **Áudio fica atrás de uma interface** (`AudioEngine`), para poder trocar a implementação.
5. **A interface só consome** o núcleo e o motor de exercícios; não contém regra musical.
6. Dependência só de cima para baixo: `ui` → (`exercises`, `lessons`, `audio`, `progress`) → `core`; `progress` → `platform`. `exercises` não importa `audio` (a `ui` orquestra o som). `core` não importa nada do resto. Ver o diagrama em `docs/06-arquitetura.md`.
7. **Uma única base de código para web e desktop.** Tudo que depende da plataforma (arquivos, MIDI, armazenamento, janela, menus) fica atrás de interfaces em `src/platform/` (ADR-0007). A `ui/` e o resto nunca chamam `window.electron`, `localStorage` ou APIs do shell diretamente; usam `PlatformServices`. Funcionalidade que só existe no desktop deve degradar com elegância na web.
8. **Notação de notas:** o núcleo usa sempre letras (C, D, E, F, G, A, B) e a altura real; a escolha entre letras e solfejo (Dó, Ré, Mi...) é só de exibição, feita por `core/notation` e escolhida pelo usuário (ADR-0008).
9. **Direitos autorais:** o repositório é público. Não versionar tablaturas, partituras, arquivos Guitar Pro/MusicXML ou áudios de músicas protegidas; usar material original ou de domínio público (ADR-0009).

## Escopo atual
Ver `docs/04-roadmap.md` e `docs/11-decisoes-de-produto.md`. **Release 1 (MVP, somente web): guitarra elétrica e violão**, nível iniciante do zero, braço interativo, escalas (com a primeira caixa da pentatônica), acordes (digitações curadas em `content/voicings/`), graus e I–IV–V da tonalidade maior, ritmo básico, 3 tipos de exercício, notação em letras ou solfejo, sequência de dias e pontuação, e notas livres no braço. Baixo e piano vêm depois, mas o modelo de instrumento já deve permitir isso. O **R1.1** (Sprint 8) traz sequências de notas montadas no braço e o metrônomo clássico; o **R2** traz leitura de tablatura e partitura (Guitar Pro e MusicXML), o nível intermediário e o afinador; o **R3** (em andamento desde o S13) traz o app desktop (macOS e Windows), com o progresso no mesmo formato e arquivos nativos; o MIDI foi para o R5, junto do piano (decisão 83). A camada `platform/` nasce no R1, só com armazenamento e capacidades; arquivos e MIDI entram nas histórias que os usam.

## Nome e pastas
Nome de trabalho: **Semínima** (provisório, pode mudar). Pasta local: `Projeto Semínima`. Para repositório, pacote e identificadores técnicos use o slug sem acento: `seminima`. Evite espalhar o nome no código; centralize em uma constante/arquivo de configuração para facilitar uma troca.

## Como trabalhar
- Antes de abrir PR, rode `npm run check` (tipos, lint, formatação, arquitetura, testes com cobertura). Lista de comandos em `docs/10-convencoes.md`.
- Antes de implementar uma história, leia sua entrada em `docs/03-backlog.md` e os critérios de aceite.
- Toda decisão arquitetural nova vira um ADR em `docs/adr/`.
- Escreva testes junto com o código, principalmente em `src/core/` (ver `docs/09-plano-testes.md`).
- Use os termos do `docs/08-glossario.md` nos nomes de código (em inglês no código, português na interface).
- Convenções de código e Git: `docs/10-convencoes.md`.
- Commits pequenos e frequentes; uma história por branch.

## Índice da documentação
| Documento | Conteúdo |
|---|---|
| `docs/01-visao-produto.md` | Problema, proposta, escopo |
| `docs/02-personas-jornada.md` | Personas e jornada |
| `docs/03-backlog.md` | Épicos e histórias com critérios de aceite |
| `docs/04-roadmap.md` | Releases e sprints |
| `docs/05-requisitos-nao-funcionais.md` | Qualidade e restrições |
| `docs/06-arquitetura.md` | Camadas, componentes, modelo de dados |
| `docs/07-decisoes.md` | Ponteiro para os ADRs e as decisões de produto |
| `docs/adr/` | Registro de decisões |
| `docs/08-glossario.md` | Vocabulário do domínio |
| `docs/09-plano-testes.md` | Estratégia de testes e definição de pronto |
| `docs/10-convencoes.md` | Estrutura de pastas, código e Git |
| `docs/11-decisoes-de-produto.md` | Decisões do PO e consequências |
| `docs/12-curriculo-inicial.md` | Módulos e lições do nível iniciante |
