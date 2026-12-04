# 06 — Arquitetura

## 1. Contexto (C4 nível 1)

```mermaid
flowchart LR
    U[Músico<br/>Guilherme] -->|usa no navegador| APP[Semínima PWA]
    U -->|usa instalado - R3| DESK[Semínima Desktop<br/>shell + mesma aplicação]
    DESK -->|carrega| APP
    APP -->|toca sons| AUDIO[(Web Audio API)]
    APP -->|lê microfone - R3| MIC[(getUserMedia)]
    APP -->|lê teclado MIDI - R3| MIDI[(Web MIDI)]
    APP -->|salva progresso| STORE[(localStorage / IndexedDB)]
    DESK -->|abre arquivos - R3| FS[(Sistema de arquivos)]
    DEV[Desenvolvedor] -->|git push| GH[GitHub]
    GH -->|CI/CD| HOST[Hospedagem estática]
    GH -->|CI/CD| PKG[Instaladores desktop]
    HOST -->|serve| APP
```

Sistema sem backend no MVP. A aplicação é **a mesma** na web e no desktop: o shell desktop apenas hospeda a interface e oferece serviços de plataforma (arquivos, MIDI), sempre via `platform/`.

## 2. Camadas e dependências (C4 nível 2)

```mermaid
flowchart TB
    UI[ui/ — React: telas, braço, teclado, tab/pauta] --> EX[exercises/ — motor de exercícios]
    UI --> LES[lessons/ — carregador de currículo]
    UI --> AUD[audio/ — AudioEngine]
    UI --> PRG[progress/ — persistência]
    UI --> PLT[platform/ — PlatformServices]
    PRG --> PLT
    AUD --> PLT
    PLT --> WEB[implementação web]
    PLT --> DSK[implementação desktop - R3]
    EX --> CORE[core/ — teoria musical + instrumentos]
    LES --> CORE
    AUD --> CORE
    LES --> CONTENT[(content/ — JSON/Markdown)]
    PRG --> STORE[(storage)]
```

**Regra de dependência:** setas só apontam para baixo. `core/` não importa nada de fora.

## 3. Módulos

### 3.1 `core/` — Teoria musical e instrumentos (TypeScript puro)
| Submódulo | Responsabilidade |
|---|---|
| `pitch` | `Note`, `Pitch` (nota + oitava), conversão MIDI/frequência, enarmonia |
| `notation` | Formatar notas e acordes para exibição: letras (C, Am7) ou solfejo (Dó, Lám7). Só apresentação; ver ADR-0008 |
| `interval` | Distância em semitons e qualidade; soma/subtração de intervalos |
| `scale` | Fórmulas de escalas e geração a partir de uma tônica |
| `chord` | Fórmulas de acordes, inversões, nomes |
| `harmony` | Modos, campo harmônico, graus e funções (R2) |
| `instrument` | `InstrumentDefinition` (dados) e funções de mapeamento posição ↔ nota |
| `fretboard` | Dado um instrumento + escala/acorde, devolve as posições que contêm cada nota |

### 3.2 `exercises/` — Motor de exercícios
Padrão **Strategy**: cada tipo de exercício implementa uma interface comum.

```ts
interface ExerciseType<Q, A> {
  id: string;
  generate(ctx: ExerciseContext): Q;          // gera a pergunta
  check(question: Q, answer: A): Result;       // valida a resposta
  explain(question: Q): string;                // explicação do certo
}
```
Tipos do MVP: `find-note`, `identify-interval/scale/chord`, `metronome-drill`.

### 3.3 `lessons/` — Currículo
Carrega lições de `content/`, resolve a ordem e pré-requisitos, entrega ao `ui/`.

### 3.4 `audio/` — Som
Interface `AudioEngine` com `playNote`, `playSequence`, `startMetronome`, `stop`. Implementação inicial com Web Audio API. O metrônomo agenda eventos no relógio do `AudioContext` (RNF-04).

### 3.5 `progress/` — Persistência
Interface `ProgressRepository` (`load`, `save`). Implementação inicial em `localStorage`/IndexedDB. Trocar por backend no futuro não afeta o resto (padrão **Repository**).

### 3.5.1 `platform/` — Serviços de plataforma (web e desktop)
Fronteira única entre a aplicação e o ambiente onde ela roda. Padrão **Adapter** + **Abstract Factory** simples: no início, a aplicação escolhe a implementação (web ou desktop) e injeta nos módulos que precisam.

```ts
interface PlatformServices {
  storage: KeyValueStore;            // get/set/remove (web: localStorage/IndexedDB; desktop: idem ou arquivo)
  files: FileService;                // openFile(filters), saveFile(name, data) — web: seletor/download; desktop: diálogos nativos
  midi?: MidiService;                // listInputs(), onNote(cb) — opcional
  capabilities: {                    // o que existe nesta plataforma
    nativeFileDialogs: boolean;
    midi: boolean;
    kind: "web" | "desktop";
  };
}
```
Regras:
- A interface pergunta `capabilities` para mostrar ou esconder recursos (ex.: botão "Abrir do computador").
- Nenhum módulo fora de `platform/` acessa `localStorage`, `window.electron` (ou equivalente) ou APIs nativas diretamente.
- Implementação em memória para testes (`createInMemoryPlatform()`).
- No desktop, a ponte com o shell é mínima e tipada; ver ADR-0007 e RNF-16.

### 3.6 `ui/` — Interface
React. Componentes de apresentação recebem dados prontos; **não contêm regra musical**. Componentes principais: `Fretboard`, `Keyboard` (R5), `ScoreView`/`TabView` (R2), `ExercisePlayer`, `LessonView`, `ProgressDashboard`.

## 4. Modelo de dados

### 4.1 Instrumento (dado)
```json
{
  "id": "guitar-6-standard",
  "name": "Guitarra 6 cordas (afinação padrão)",
  "family": "fretted",
  "strings": [
    { "index": 1, "open": "E4" },
    { "index": 2, "open": "B3" },
    { "index": 3, "open": "G3" },
    { "index": 4, "open": "D3" },
    { "index": 5, "open": "A2" },
    { "index": 6, "open": "E2" }
  ],
  "frets": 22,
  "markers": [3, 5, 7, 9, 12, 15, 17, 19, 21, 24]
}
```
Violão (de nylon e de aço) e baixo são outras definições no mesmo formato, só com dados diferentes. Piano (R5) será `family: "keyboard"` com faixa de teclas, no mesmo contrato de "dar a nota de uma posição".

### 4.2 Lição (dado)
```json
{
  "id": "beginner-major-scale",
  "level": "beginner",
  "order": 12,
  "title": "Escala maior",
  "prerequisites": ["beginner-tones-semitones"],
  "body": "markdown/beginner-major-scale.md",
  "visualization": { "type": "scale", "root": "C", "scale": "major" },
  "exercises": [
    { "type": "find-note", "params": { "strings": [3], "notes": "scale" } },
    { "type": "identify-scale", "params": { "pool": ["major", "natural-minor"] } }
  ]
}
```

### 4.3 Progresso (dado do usuário, versionado)
```json
{
  "schemaVersion": 1,
  "completedLessons": ["beginner-tones-semitones"],
  "exerciseStats": { "find-note": { "attempts": 120, "correct": 97 } },
  "bestBpm": { "major-scale-8th": 92 },
  "streak": { "current": 4, "lastDay": "2026-12-03" }
}
```
O campo `schemaVersion` permite migrar dados no futuro.

## 5. Fluxo exemplo: "Tocar a escala maior de Sol"
1. `ui/` pede a `core/scale` a escala `G major` → lista de `Pitch`.
2. `core/fretboard` mapeia as notas para posições no instrumento ativo.
3. `ui/Fretboard` destaca as posições.
4. Ao clicar em "Ouvir", `ui/` chama `audio.playSequence(pitches)`.
5. `AudioEngine` converte `Pitch` em frequência e agenda a reprodução.

## 6. Decisões-chave
Ver `docs/adr/`. Resumo: PWA (0001), TypeScript (0002), conteúdo em dados (0003), instrumento como dado (0004), biblioteca de tab/partitura a decidir após spike (0005), áudio via Web Audio API (0006), desktop como shell sobre a mesma base web (0007, shell a definir após SP-04), notação em letras e solfejo (0008), repositório público e licença (0009, em aberto).

## 7. Estrutura de pastas (alvo)
Ver `docs/10-convencoes.md`.

## 8. Evolução prevista
- **R1:** `platform/` (web e em memória para testes), `core/notation`, instrumentos guitarra e violão.
- **R2:** `harmony`, `ScoreView`/`TabView` (via biblioteca; abre Guitar Pro e MusicXML), conteúdo intermediário.
- **R3:** shell desktop para macOS e Windows (ADR-0007), exportar/importar progresso, `FileService` e `MidiService` no desktop.
- **R4:** baixo e afinações (só dados), detecção de altura em `audio/` (`PitchDetector`), exercícios de ouvido.
- **R5:** `Keyboard` (piano), possível backend opcional.

## 9. Riscos arquiteturais
| Risco | Mitigação |
|---|---|
| Modelo de instrumento não acomodar piano | Interface por "posição → nota"; protótipo conceitual do piano ainda no R1 (só no papel) |
| Acoplar regra musical à UI | Regras 1 e 5; revisão de PR |
| Biblioteca de tab/partitura limitar o design | Spike SP-01 + camada de adaptação própria |
| Dados de lição inconsistentes | Validação por esquema (ex.: Zod/JSON Schema) no carregamento |
| Código dependente de plataforma vazando para a UI | Regra 7 do `CLAUDE.md`; teste de arquitetura (ex.: `dependency-cruiser`) proibindo imports fora de `platform/` |
| Comportamento de áudio/MIDI diferente entre navegador e shell desktop | SP-04 e checklist de fumaça por release (RNF-15) |
