# 06 — Arquitetura

## 1. Contexto (C4 nível 1)

```mermaid
flowchart LR
    U[Músico<br/>Guilherme] -->|usa no navegador| APP[Semínima PWA]
    U -->|usa instalado - R3| DESK[Semínima Desktop<br/>shell + mesma aplicação]
    DESK -->|carrega| APP
    APP -->|toca sons| AUDIO[(Web Audio API)]
    APP -->|lê microfone - R2| MIC[(getUserMedia)]
    APP -->|lê teclado MIDI - R3| MIDI[(Web MIDI)]
    APP -->|salva progresso| STORE[(localStorage / IndexedDB)]
    DESK -->|abre arquivos - R3| FS[(Sistema de arquivos)]
    DEV[Desenvolvedor] -->|git push| GH[GitHub]
    GH -->|CI/CD| HOST[GitHub Pages - ADR-0010]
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
    PLT --> WEB[implementação web]
    PLT --> DSK[implementação desktop - R3]
    EX --> CORE[core/ — teoria musical + instrumentos]
    LES --> CORE
    AUD --> CORE
    LES --> CONTENT[(content/ — JSON/Markdown)]
    PRG --> STORE[(storage)]
```

**Regra de dependência:** setas só apontam para baixo. `core/` não importa nada de fora. `exercises/` e `lessons/` não importam `audio/`: quando um exercício precisa de som (ex.: `metronome-drill`), a `ui/` orquestra o `AudioEngine` a partir dos dados do exercício. `audio/` não depende de `platform/`: a Web Audio API existe igual no navegador e no shell desktop, e o próprio `AudioEngine` já é a abstração trocável (ADR-0006).

## 3. Módulos

### 3.1 `core/` — Teoria musical e instrumentos (TypeScript puro)
| Submódulo | Responsabilidade |
|---|---|
| `pitch` | `Note`, `Pitch` (nota + oitava), conversão MIDI/frequência, enarmonia |
| `notation` | Formatar notas e acordes para exibição: letras (C, Am7, C7M) ou solfejo (Dó, Lám7, Dó7M); no solfejo só a raiz muda. Também o nome dos intervalos em português (3ª maior). Só apresentação; ver ADR-0008 |
| `interval` | Distância em semitons e qualidade; soma/subtração de intervalos |
| `scale` | Fórmulas de escalas e geração a partir de uma tônica; os 7 modos da escala maior, gerados a partir da escala-mãe (US-105) |
| `chord` | Fórmulas de acordes, inversões, nomes |
| `rhythm` | Figuras (`NoteValue`), compasso (`TimeSignature`), duração em segundos a partir do BPM, subdivisão do tempo e os cliques de um compasso (R1, US-106). Diz quais são os cliques e o intervalo entre eles; quem os agenda é o `audio` |
| `harmony` | R1: tríades por grau e I–IV–V de uma tonalidade maior (US-107), empilhadas em terças com as notas da escala, para manter a grafia dela. R2 (US-105): `harmonicField` dá, para um tom maior ou menor, a tríade e a tétrade de cada grau, com o numeral e a função (tônica, subdominante, dominante). No tom menor os graus vêm da menor natural, e o campo traz também o V e o vii° da menor harmônica (decisão 63). `chordOnDegree` empilha terças com as notas da escala e serve às tríades da US-107 e ao campo. Os modos ficam em `scale` (`createMode`). |
| `instrument` | `InstrumentDefinition` (dados) e funções de mapeamento posição ↔ nota |
| `fretboard` | Dado um instrumento + escala/acorde, devolve as posições que contêm cada nota; lê e confere digitações (`ChordVoicing`, `voicingNotes`, US-303); calcula caixas de escala numa janela de trastes (R1: primeira caixa da pentatônica, US-305; R2: 5 caixas, US-304) |

### 3.2 `exercises/` — Motor de exercícios
Padrão **Strategy**: cada tipo de exercício implementa uma interface comum.

```ts
interface ExerciseType<Params, Question, Answer, Result, Solution> {
  id: string;
  generate(params: Params, ctx: ExerciseContext, previous?: Question): Question; // nunca repete a anterior
  check(question: Question, answer: Answer, ctx: ExerciseContext): Result;     // valida a resposta
  explain(question: Question, ctx: ExerciseContext): Solution;                 // a resposta certa
}
```
`ExerciseContext` traz o instrumento e uma fonte de acaso (`random`), que os testes fixam. O motor devolve **dados, não texto**: a `ui/` escreve a pergunta e a explicação com os textos de `content/strings/` e na notação escolhida. O placar da sessão (`SessionScore`) começa do zero a cada exercício e não é salvo; o que fica salvo é o total por tipo de exercício, em `exerciseStats` (§4.3).
Tipos do MVP: `find-note` (US-601), `identify-interval/scale/chord` (US-602), `metronome-drill` (US-603). No `find-note`, a pergunta é uma nota numa corda ("Toque Lá na corda 3"), a resposta é uma posição tocada no braço, e a explicação são todas as casas da nota naquela corda, até o último traste da pergunta (12 por padrão). Nos três `identify-*` (US-602), a pergunta mostra notas no braço com a tônica destacada e traz o som (melódico para intervalo e escala, harmônico para acorde) e 4 opções, sem repetidas, tiradas do `pool` do exercício e sempre com a correta. O intervalo mostra a tônica e a segunda nota ao alcance da mão (mesma corda ou mais fina, até 4 casas); escala e acorde mostram suas notas numa posição de mão (uma casa abaixo da tônica até três acima), com a tônica numa das duas cordas mais grossas. A explicação são as notas e os graus a partir da tônica.

O motor não toca som nem lê o relógio: `metronome-drill` só descreve a rodada (BPM, compasso, compassos de contagem e de execução) e calcula a próxima a partir do que o usuário diz. Ele **não** implementa `ExerciseType`: não há pergunta nem resposta a corrigir, porque o app não ouve o instrumento. Uma rodada é a escala numa oitava, da tônica à oitava e de volta, arredondada para compassos inteiros. A `ui/` (`DrillPlayer`) usa esses dados para chamar o `AudioEngine`. Assim `exercises/` continua dependendo só de `core/`.

### 3.3 `lessons/` — Currículo
Carrega lições de `content/`, resolve a ordem e pré-requisitos, entrega ao `ui/`. `loadCurriculum` lê os módulos (`content/lessons/modules.json`), cada lição e seu texto, e confere o conjunto: cada lição num módulo que existe, uma lição por posição na ordem e pré-requisitos que existem e vêm antes. O texto é lido por `parseLessonText` num **subconjunto de Markdown** (decisão 38): parágrafos, subtítulos `## `, listas `- ` e `1. `, **negrito** e *itálico*, mais os marcadores `{note:C#}` e `{chord:A:m7}` (ADR-0008). O resultado são blocos de dados; nenhum HTML do arquivo chega à tela. É a única camada que lê os dados de `content/` (a `ui/` só lê os textos de `content/strings/`), então também carrega e valida os instrumentos (`loadInstruments`), os de mais cordas primeiro. As lições foram escritas para seis cordas na afinação padrão: com outro instrumento (um baixo, outra afinação), o `App` as mostra na guitarra, comparando as cordas com `sameTuning` (`core/instrument`), e a aba avisa (decisão 93). Arquivo inválido gera `InvalidContentError`, com o nome do arquivo e o problema.

### 3.4 `audio/` — Som
Interface `AudioEngine` com `playTogether` (uma nota ou um acorde), `playSequence`, `playSteps` (US-310), `stop`, `startMetronome`, `stopMetronome`, `metronomeBeat` (US-308), `playMeasures` e `setVolume`. Notas e metrônomo são duas linhas separadas. Nas notas, só uma coisa soa por vez: tocar algo interrompe o que estava tocando. O metrônomo segue enquanto as notas vêm e vão; `stop` para só as notas. O `playMeasures` (US-603) toca o metrônomo por alguns compassos e para sozinho: avisa cada tempo quando ele soa e diz, no fim, se chegou ao último ou foi interrompido. Só um metrônomo toca por vez: o treino toma o lugar do painel, que é avisado por `onReplaced`, e o painel toma o lugar do treino. Como uma rodada tem fim, `stop` também a encerra. O volume vale para os dois. A implementação (`audio/web/`) usa a Web Audio API, e só o `main.tsx` a escolhe. O som de corda é gerado por síntese Karplus-Strong (`pluck`), sem gravações, e é o mesmo para guitarra e violão. Uma sequência tem fim, então é agendada inteira de uma vez no relógio do `AudioContext`. O metrônomo agenda os cliques no relógio do `AudioContext` (RNF-04), com tempos e subdivisões calculados por `core/rhythm`: um timer acorda a cada 25 ms e marca os cliques dos próximos 100 ms (agendamento "lookahead"). Um timer atrasado só marca mais tarde, sem mudar a hora dos cliques. Mudar o andamento com o metrônomo tocando vale a partir do próximo clique, sem perder a contagem; mudar o compasso ou a subdivisão começa um compasso novo. O clique é um tom curto sintetizado (`click`), mais agudo e forte no acento. O `playSteps` toca os passos de uma sequência do usuário (`TimedStep` de `core/sequence`: as alturas que soam juntas e quantos segundos duram; sem alturas é uma pausa). Como pode repetir sem fim, ele é agendado como o metrônomo, com o mesmo timer de 25 ms e a mesma janela de 100 ms, e avisa cada passo quando ele soa, para a tela destacá-lo no braço. Cada nota soa até o fim do seu passo. Um passo com `bend` (US-802) sobe a nota em semitons sem tocá-la de novo, e um passo com `slide` continua a nota do passo anterior e desliza até a nova: os dois mudam o `detune` da fonte que já soa, numa rampa curta. Com a opção de metrônomo, os cliques começam no mesmo instante do primeiro passo, no mesmo relógio, então os dois andam juntos. Esse metrônomo toma o lugar do painel, como o treino, e para junto com os passos. Ligar o metrônomo do painel durante a sequência devolve os cliques ao painel, e os passos seguem tocando. O `metronomeBeat` diz onde o metrônomo está agora, em tempos desde o primeiro clique (2,5 é o meio do caminho do terceiro para o quarto), lido no relógio do `AudioContext` a partir dos últimos tempos marcados. Ele não lê um timer, então o desenho não sai do tempo depois de alguns minutos. Mudar o andamento traz o próximo clique para mais perto ou mais longe, e a contagem anda até um tempo de uma vez. O pêndulo do visual Madeira (`ui/metronome/pendulum.tsx`, US-308) pergunta isso a cada quadro (`requestAnimationFrame`): o braço fica num extremo a cada clique e no meio entre dois. Com "reduzir movimento" ligado, o CSS deixa o braço parado, e uma luz acende a cada tempo. Os nomes de andamento (Largo a Prestissimo) e o BPM onde cada um começa ficam em `core/rhythm` (`TEMPO_MARKINGS`, `tempoMarking`). Depende só de `core/`; não passa por `platform/` (ver a regra de dependência acima).

### 3.5 `progress/` — Persistência
Interface `ProgressRepository` (`load`, `save`). Grava pelo `KeyValueStore` de `platform/` (no navegador, `localStorage`/IndexedDB). Guarda também as configurações do usuário (`settings`: notação, instrumento, volume, visual), no mesmo documento versionado (§4.3). Trocar por backend no futuro não afeta o resto (padrão **Repository**).

**Arquivo de progresso (US-1103, decisão 89):** `progress/transfer.ts` leva o progresso da web para o desktop e de volta. `exportProgress` escreve o documento de §4.3 dentro de um envelope `{app: "seminima", kind: "progress", exportedAt, progress}`, e `importProgress` lê o mesmo arquivo nos dois. O `app` do envelope faz parte do formato: não muda se o app trocar de nome. Um arquivo que não é progresso, um progresso danificado e um de versão mais nova são recusados com `ImportError`, sem tocar no que está salvo. Importar **substitui** o progresso inteiro, depois que o usuário compara lições, pontos e respostas dos dois (`summarize`) e confirma; o `ProgressFile` fica acima do rodapé e salva o arquivo com `FileService.save`.

- **Abrir:** o `main.tsx` carrega o progresso (`startProgress`) antes de desenhar a tela, para o app já abrir no visual salvo.
- **Salvar:** cada mudança (`completeLesson`, `recordAnswer`, `changeSettings`) é uma função pura. O `useProgress`, na `ui/`, aplica a mudança na tela e de novo sobre o que está salvo, uma por vez. Assim, duas abas abertas não apagam o que a outra salvou.
- **Sequências salvas (US-311):** as regras ficam em `progress/sequences.ts`: salvar com nome, trocar os passos, renomear e apagar, sempre por `id`. O `id` vem de quem chama (`crypto.randomUUID()` na `ui/`), porque a mudança roda duas vezes, na tela e no que está salvo, e precisa dar o mesmo resultado nas duas. O `App` junta essas funções num `SequenceLibrary` e o passa ao painel da sequência.
- **Dia de estudo (US-905):** as regras estão em `progress/streak.ts` e recebem o dia como texto (`2026-12-04`), sem ler o relógio. Quem lê é a `ui/`, com `localDay`, no fuso do dispositivo, uma vez por resposta ou lição. Um `lastDay` um dia à frente é uma viagem para o oeste, e o dia já vale; mais que isso, o relógio estava errado, e a sequência recomeça.
- **Problemas:** nenhum impede o app de abrir; a `ui/` mostra um aviso. Com o armazenamento bloqueado ou cheio, o progresso vale só enquanto o app está aberto. Um dado ilegível vai para a chave `progress-backup` e o app recomeça do zero. Um dado salvo por uma versão mais nova fica intacto, e nada é gravado por cima.

### 3.5.0 App desktop (US-1102, ADR-0007)
O app desktop é o **mesmo build da web** numa janela do Electron. `desktop/main.ts` é o processo principal: serve os arquivos do build pelo endereço `app://seminima/` (uma origem de verdade, diferente de `file://`), recusa qualquer navegação para fora do app e qualquer janela nova, e só concede a permissão do microfone, para o afinador. A página roda com `contextIsolation` e `sandbox` e não recebe Node. A única ponte com o shell é `desktop/preload.cts` (US-1104), que põe em `window.electron` só duas chamadas: `openFile(extensões)` e `saveFile(arquivo)`. Do outro lado, `desktop/dialogs.ts` mostra os diálogos Abrir e Salvar do sistema, lê e grava o arquivo escolhido e guarda a última pasta usada em `dialogs.json`, na pasta de dados do app (decisão 90). Ele só atende páginas do próprio app e confere cada pedido com as regras de `desktop/files.ts` (testadas): só uma lista de extensões, só um nome de arquivo simples, até 50 MB. Na página, só `platform/desktop/` lê a ponte, e `main.tsx` escolhe `createDesktopPlatform` quando ela existe. As regras de endereço e de permissão ficam em `desktop/serve.ts`, com testes. O build do desktop (`vite build --mode desktop`) deixa de fora o service worker: os arquivos já estão no pacote, e um service worker não se registra num esquema próprio (SP-04). Os instaladores saem do CI (`.github/workflows/desktop.yml`, decisão 88), sem assinatura da Apple (decisão 81); no Mac, `desktop/sign-ad-hoc.mjs` assina o app localmente (*ad hoc*), porque o chip Apple não abre um app cuja assinatura não confere com os arquivos.

### 3.5.1 `platform/` — Serviços de plataforma (web e desktop)
Fronteira única entre a aplicação e o ambiente onde ela roda. Padrão **Adapter** + **Abstract Factory** simples: no início, a aplicação escolhe a implementação (web ou desktop) e injeta nos módulos que precisam.

```ts
interface PlatformServices {
  storage: KeyValueStore;            // R1 — get/set/remove (web: localStorage/IndexedDB; desktop: idem ou arquivo)
  capabilities: {                    // R1 — o que existe nesta plataforma
    nativeFileDialogs: boolean;      // false até o desktop (R3)
    midi: boolean;                   // US-1105 (R5): web, se o navegador tem Web MIDI; desktop, sempre
    kind: "web" | "desktop";
  };
  files: FileService;                // R2 (US-703) — open(extensões) → {name, bytes} ou undefined; web: seletor de arquivo; desktop (US-1104): diálogo Abrir do sistema. R3 (US-1103) — save({name, text, type}); web: download feito na página; desktop (US-1104): diálogo Salvar do sistema
  midi: MidiService;                 // R5 (US-1105) — open(onNote, onDevices) → {close}; web e desktop: Web MIDI (o Electron libera a permissão "midi", não a SysEx); MidiError 'unavailable' | 'denied'
}
```
No R1 só existiam `storage` e `capabilities` (US-1101). `files` entrou com a US-703, só com `open`; `midi` entrou com a US-1105 (decisão 100). Não se cria interface sem uso.
Regras:
- A interface pergunta `capabilities` para mostrar ou esconder recursos (ex.: botão "Abrir do computador").
- Nenhum módulo fora de `platform/` acessa `localStorage`, `window.electron` (ou equivalente) ou APIs nativas diretamente.
- O `KeyValueStore` é assíncrono (`Promise`), para aceitar IndexedDB ou arquivo sem mudar quem usa. Guarda só texto; o formato e a validação dos dados são de `progress/`.
- Na web, usa `localStorage` com o slug do app como prefixo das chaves (`seminima:...`), porque todos os sites do GitHub Pages da mesma conta dividem a mesma origem.
- Armazenamento bloqueado ou cheio rejeita com `StorageError`; quem chama decide o que mostrar ao usuário.
- `platform/index.ts` exporta só o contrato. O ponto de entrada (`main.tsx`) escolhe a implementação e a injeta, a partir da US-901, primeira a usar o armazenamento.
- Implementação em memória para testes (`createInMemoryPlatform()`). Os mesmos testes de contrato rodam contra todas as implementações.
- No desktop, a ponte com o shell é mínima e tipada; ver ADR-0007 e RNF-16.

### 3.6 `ui/` — Interface
React. Componentes de apresentação recebem dados prontos; **não contêm regra musical**. Componentes principais: `Fretboard`, `Keyboard` (R5), `Tablature` (R2, US-701, com a pauta da US-702), `ExercisePlayer`, `LessonView`, `ProgressDashboard`.

O `Fretboard` recebe o instrumento e uma função que, dada a nota e a posição, diz como marcá-la (`NoteMark`: o texto e o papel, que pode ser tônica, nota da escala, do acorde, nota comum ou, nas notas livres, marcada ou não) ou que não há nada a mostrar; quem o usa decide. É uma **tabela HTML** (cordas × trastes), não um desenho em SVG ou canvas: leitores de tela conseguem percorrê-la, ela rola no celular e cada nota é um botão, que toca o som da posição. A tecla Tab para em uma nota só; as setas levam às outras. O `main.tsx` carrega os instrumentos e os passa para a interface.

**Notas livres (US-309):** as marcas são uma lista de posições na ordem em que o usuário tocou nelas, com as regras em `core/fretboard/free-notes.ts` (marcar e desmarcar, o que soa em cada instrumento, se há duas na mesma corda). Ficam no `FretboardExplorer` enquanto o app está aberto e não são salvas sozinhas; o que se salva são as sequências (US-311). Uma marca além do fim de um braço mais curto só fica escondida: volta ao trocar para o instrumento que a tem.

**Sequências (US-310):** uma sequência (`NoteSequence` em `core/sequence`) é uma lista de passos. Cada passo (`SequenceStep`) tem as posições marcadas no braço (corda e casa, como as notas livres) e a sua figura (`NoteValue`, de semibreve a semicolcheia; decisão 51). Um passo sem posições é uma pausa (decisão 52). O núcleo acrescenta, troca, duplica, apaga e move passos, sem mudar a lista recebida, e `timeSteps` transforma a sequência em alturas e segundos para um instrumento e um andamento. Guardar posições, e não alturas, deixa a sequência pronta para virar tablatura no R2 (US-701). A sequência fica no `FretboardExplorer` enquanto o app está aberto. O `SequencePanel` (`ui/fretboard/`) usa as marcas do braço como o próximo passo, ou como o passo em edição, e continua montado, só escondido, quando o usuário olha uma escala ou um acorde. As sequências salvas ficam no progresso (§3.5, §4.3); a lista "Minhas sequências" fica embaixo do painel.

**Tablatura (US-701):** a regra de escrever a sequência em compassos fica no núcleo: `sequenceBars` (`core/sequence/bars.ts`) divide os passos em compassos de 4/4. Um passo que atravessa a barra de compasso vira figuras ligadas (`WrittenNote.tied`), da mais longa para a mais curta; uma pausa é dividida do mesmo jeito, sem ligadura; e o último compasso é completado com pausas. Cada figura escrita guarda o passo a que pertence, para o destaque do passo que soa. A `ui/score/` desenha: `Tablature` recebe a sequência, o passo que soa e o visual, e usa um `ScoreRenderer`, a interface que esconde a biblioteca (ADR-0005). A implementação com a alphaTab (`alphatab-renderer.ts`) é o único arquivo que importa a biblioteca, e uma regra do dependency-cruiser garante isso. Ela é criada em `main.tsx` e chega à tela como o `AudioEngine`, e os testes usam um renderizador falso. A biblioteca só é carregada (`import()` dinâmico) quando a primeira tablatura aparece, sem o worker e sem o som dela, e a fonte de notação vem com os arquivos do app. O desenho fica numa linha só, que rola para os lados e acompanha o passo que soa. As cores vêm do visual: trocar entre Compasso e Madeira desenha a tablatura de novo, e o destaque do passo volta em seguida (#84).

**Pauta (US-702):** a mesma `alphatab-renderer.ts` desenha a pauta em cima da tablatura, numa só imagem (`\staff {score tabs}`): clave de sol, escrita uma oitava acima do som, como é costume na guitarra e no violão. Os acidentes vêm do núcleo (`pitchAt`, com sustenidos, como no braço), forçados nota a nota, e o destaque do passo que soa cobre a coluna inteira, da pauta à tablatura. O `destroy` remove só a superfície do próprio renderizador, porque um renderizador novo pode já estar desenhando no mesmo elemento. A alphaTab só desenha a atribuição "♪ alphaTab.net" em partituras com mais de 10 compassos; ela nunca é escondida, coberta nem cortada pelo app.

**Abrir partitura (US-703):** a área **Ler** abre um arquivo Guitar Pro (3 a 8) ou MusicXML (`.musicxml`, `.xml`, `.mxl`) pelo `FileService`. O arquivo é lido na página e nunca sai do aparelho. A alphaTab é carregada só quando o primeiro arquivo é escolhido. `createAlphaTabFileRenderer`, no mesmo `alphatab-renderer.ts`, lê o arquivo (`ScoreLoader`), recusa o que não é partitura com `InvalidScoreFileError` e desenha uma faixa por vez, em páginas que quebram na largura da tela. Toda pauta ganha a tablatura junto. Quando o arquivo não traz cordas e casas, como a maioria dos MusicXML, `placeTogether` (`core/fretboard/place.ts`) põe as notas de cada tempo em cordas diferentes, o mais perto possível da pestana, na afinação do instrumento escolhido (decisão 74).

**Caixas e CAGED (US-304):** `pentatonicBoxes` (`core/fretboard/scale-box.ts`) calcula as 5 caixas para qualquer afinação: a partir de cada nota da pentatônica menor na corda mais grossa, toma as notas da escala em ordem, duas por corda. `cagedVoicings` (`core/fretboard/caged.ts`) não precisa de conteúdo novo: leva as digitações abertas de `content/voicings` (C, A, G, E e D maiores) até a tônica com `moveVoicing`, e a interface mostra as formas como qualquer digitação. Desde a US-313 faz o mesmo com os acordes menores, a partir de Am, Em, Dm, Cm e Gm abertos.

**Técnicas (US-801):** cada técnica é um arquivo de `content/techniques/` (lido e validado por `lessons/techniques.ts`), com a descrição e exercícios graduais. Cada exercício é uma sequência da US-310 com andamento inicial e alvo. Um passo pode levar `technique` (`core/sequence`: palhetada para baixo ou para cima, ligado, slide, bend de um tom e vibrato). `sequenceBars` a mantém só na primeira figura do passo, e o `alphatex.ts` a escreve: bend e vibrato na própria nota, palhetada no tempo, e ligado e slide na nota de onde saem, isto é, na figura anterior. **Teclado (US-204, decisão 99, ADR-0004):** `KeyboardDefinition` (`core/instrument/keyboard.ts`) tem só a extensão; `keyboardKeys` lista as teclas, com as pretas marcadas. `app.tsx` escolhe a vista pela família: `KeyboardExplorer` e `Keyboard` (`ui/keyboard/`) para teclado; as outras abas usam a guitarra padrão. **Base de acompanhamento (US-404, decisão 97):** cada progressão é um arquivo de `content/progressions/` (lido por `lessons/progressions.ts`), com graus do campo harmônico. `progressionChords` (`core/harmony/progression.ts`) monta os acordes num tom, com o V maior no tom menor, e `backingPitches` dá a tônica no baixo e o acorde em posição fechada acima. A `BackingTrack` (`ui/practice/`) toca tudo com `playSteps` em laço, um passo por tempo. A `TechniqueLibrary`, na aba Praticar, desenha cada exercício com a mesma `Tablature` das sequências e o toca com `playSteps` (US-802), marcando o passo que soa, no andamento escolhido entre o inicial e o alvo. `timeSteps` leva o bend (um tom, `BEND_SEMITONES`) e o slide para o som.

**Nível intermediário (US-503):** as lições do nível `intermediate` usam as mesmas peças. A visualização `scale` aceita `box` de 1 a 5 (`pentatonicBoxes`), e há duas novas: `mode` (`createMode`) e `arpeggio` (as notas de um acorde pelo braço). As três passam por `notesOnNeck`, em `lesson-visual.tsx`, que marca as notas com o intervalo da fórmula e toca a subida e a descida (`scaleUpAndDown`, que agora aceita qualquer `{ root, notes }`).

**Afinador (US-405, ADR-0012):** `core/tuning` detecta a frequência de um quadro de amostras com YIN (`detectFrequency`) e a compara com as cordas soltas do instrumento (`readString`, em cents, com `IN_TUNE_CENTS` = 5). O microfone é `PlatformServices.microphone`: na web, `getUserMedia` sem o processamento de voz do navegador e um `AnalyserNode` de 4096 amostras; nos testes, `createInMemoryMicrophone`. O `TunerPanel` fica na aba Afinador e só é montado com ela aberta (US-407), então sair da aba desliga o microfone e a nota de referência. Ele abre o microfone **no próprio toque em Ligar** (não num efeito nem depois de um `await`), lê um quadro a cada 80 ms e o fecha ao desligar ou ao desmontar. O `AudioContext` do microfone nasce e é retomado antes de esperar a permissão: o Safari deixa pausado um áudio iniciado fora de um gesto, e o afinador ouviria só silêncio (#119, achado no teste do PO no iPhone). No mesmo teste, um violão real quase não aparecia. Por isso a detecção aceita sons a partir de 0,0002 de volume (um violão a meio metro do celular chega a ~0,005, e uma guitarra elétrica desligada, a ~0,0005, #122); quem barra o ruído é o YIN, e não esse limite. O microfone da web passa por um filtro passa-baixa de 1500 Hz antes do analisador, usa o vale mais fundo do YIN quando nenhum passa do limite (abaixo de 0,3), e a tela mostra a mediana das últimas 5 leituras (`steadyFrequency`), que fica na tela por 4 s. As **notas de referência** (US-406) usam `AudioEngine.holdNote`: uma onda triangular contínua na altura da corda solta, que para com `stop()` ou com outra nota. O som só passa pela memória. O teste de ponta a ponta usa um som sintético de corda como microfone falso do Chromium. **Responder tocando (US-403):** o `FindNotePlayer` usa o mesmo microfone por `useHeardNotes` (`ui/practice/`), que lê a cada 80 ms, conta uma nota quando `steadyNote` (`core/tuning`) vê três leituras seguidas na mesma nota, e só repete a mesma nota depois de um silêncio. `placeOfHeard` (`exercises/find-note.ts`) leva a nota à casa da corda pedida, em qualquer oitava, e a resposta é conferida como um toque.

**Abas:** o app tem três, **Explorar** (o braço, com a escolha entre escala, acorde e notas livres), **Praticar** (exercícios de `content/practice/`, US-601) e **Lições** (US-501). As duas últimas tocam exercícios pelo mesmo `ExercisePlayer`, que escolhe o player pelo `type`. A aba Lições mostra o currículo por nível e módulo; a lição tem objetivo, texto (`LessonText`), braço (`LessonVisual`), exercícios e o botão **Concluir lição** (decisão 36). Pré-requisitos não concluídos aparecem como sugestão, sem bloquear (decisão 37). As lições concluídas ficam no `App` enquanto ele está aberto; salvar é da US-901.

**Sequência e pontuação (US-905):** a `StudyBar` fica acima das abas, em todas elas: os dias seguidos, quanto falta para hoje valer e os pontos. O `useToday` confere o relógio a cada minuto e quando o usuário volta ao app, para o dia virar também com ele aberto.

**Notação:** o `App` guarda o `NotationStyle` escolhido e o passa a quem mostra notas. `formatNote` e `formatChord` exigem o estilo, sem padrão, para nenhuma tela esquecer a escolha do usuário.

**Visuais:** o app tem dois, `measure` (Compasso) e `wood` (Madeira). O `App` guarda a escolha e marca a página com `data-theme`; a troca é feita **só por CSS**, sobre o mesmo HTML. Os componentes não perguntam qual é o visual, com uma exceção: o desenho decorativo do topo (`ThemeArt`). As fontes vêm no próprio app, sem serviço externo, para funcionar offline (RNF-05) e não expor o usuário (RNF-11).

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
  "markers": [3, 5, 7, 9, 12, 15, 17, 19, 21]
}
```
Os `markers` só podem citar trastes que existem (≤ `frets`); a validação por esquema (Zod, em `lessons/`) garante isso, além das cordas numeradas de 1 a N em ordem e do nome do arquivo igual ao `id`. Violão (de nylon e de aço) e baixo são outras definições no mesmo formato, só com dados diferentes. Piano (R5) será `family: "keyboard"` com faixa de teclas, no mesmo contrato de "dar a nota de uma posição".

### 4.2 Lição (dado)
```json
{
  "id": "beginner-major-scale",
  "level": "beginner",
  "module": 3,
  "order": 12,
  "title": "Escala maior",
  "goal": "Montar a escala maior a partir de qualquer nota.",
  "prerequisites": ["beginner-tones-semitones"],
  "body": "markdown/beginner-major-scale.md",
  "visualization": { "type": "scale", "root": "C", "scale": "major" },
  "exercises": [
    {
      "title": "Qual escala?",
      "type": "identify-scale",
      "params": { "pool": ["major", "natural-minor", "major-pentatonic", "minor-pentatonic"] }
    }
  ]
}
```
O arquivo fica em `content/lessons/<id>.json` e o texto em `content/lessons/markdown/`. `module` aponta para `content/lessons/modules.json` (`{ level, number, title }`); `order` é a posição no currículo inteiro; `goal` é o objetivo em uma frase; `prerequisites` e `exercises` são opcionais. A `visualization`, também opcional, é uma escala (`{ type: "scale", root, scale, labels?, frets?, box? }`: nomes ou graus nas notas, só entre duas casas, ou só a primeira caixa da pentatônica), digitações de um ou mais acordes, de `content/voicings/` (`{ type: "chords", chords: [{ root, chord }], labels? }`: nomes, graus ou dedos nas notas; com mais de um, o usuário escolhe qual ver, e a escolha também toca o acorde), os acordes I, IV e V de uma tonalidade maior (`{ type: "progression", tonic }`, montados por `oneFourFive` de `core/harmony`), notas (`{ type: "notes", notes: "natural" | "all", strings?, maxFret? }`) ou a forma de intervalos a partir de uma raiz (`{ type: "intervals", root: { string, fret }, intervals, labels? }`). A forma usa `intervalShapeNote` de `core/fretboard`, a mesma regra do `identify-interval`: a outra nota fica na corda da raiz ou numa mais fina, de uma casa abaixo a quatro acima, o mais perto da casa da raiz. Um desenho que não cabe no instrumento escolhido vira um aviso, e um teste confere que todas as lições cabem em todos os instrumentos do app. Cada exercício é um `{ type, params }` igual aos de `content/practice/` (§4.5), mais um `title`.

### 4.3 Progresso (dado do usuário, versionado)
```json
{
  "schemaVersion": 1,
  "completedLessons": ["beginner-tones-semitones"],
  "exerciseStats": { "find-note": { "attempts": 120, "correct": 97 } },
  "bestBpm": { "C-major-eighth": 92 },
  "answersByDay": { "2026-12-14": { "attempts": 12, "correct": 10 } },
  "bpmHistory": { "C-major-eighth": [{ "day": "2026-12-10", "bpm": 80 }, { "day": "2026-12-14", "bpm": 92 }] },
  "streak": { "current": 4, "lastDay": "2026-12-03", "today": { "day": "2026-12-04", "answers": 6 } },
  "score": { "total": 1240 },
  "sequences": [
    {
      "id": "6f1c…",
      "name": "Riff em Ré",
      "steps": [
        { "notes": [{ "string": 5, "fret": 5 }, { "string": 4, "fret": 7 }], "value": "quarter" },
        { "notes": [], "value": "half" }
      ]
    }
  ],
  "settings": {
    "notationStyle": "letters",
    "instrumentId": "guitar-6-standard",
    "volume": 0.8,
    "theme": "measure"
  }
}
```
O campo `schemaVersion` permite migrar dados no futuro; campo novo e opcional não muda a versão, e um campo que o app não conhece é mantido ao salvar. `exerciseStats` conta as respostas por tipo de exercício, da aba Praticar e das lições (US-901); `bestBpm` (US-603, opcional) guarda o maior BPM com "consegui" por treino, e a chave é formada pela tônica, escala e figura, para o mesmo treino em Praticar e numa lição dividir o recorde; `answersByDay` (US-902, opcional) conta as respostas e os acertos de cada dia local, só dos últimos 90 dias; `bpmHistory` (US-902, opcional) guarda cada novo recorde de um treino, com o dia, para a evolução do BPM. Os dois, ilegíveis, recomeçam vazios. `streak` e `score` (US-905, opcionais) guardam a sequência e os pontos, 10 por acerto. `streak.lastDay` é o último dia que valeu, e `streak.today` conta as respostas do dia até ele valer (decisão 45); depois disso, sai do documento. Zerar a sequência não grava nada: `streakOn` compara `lastDay` com o dia de hoje ao mostrar. Um `streak` ou `score` ilegível recomeça do zero, sem levar as lições junto. `sequences` (US-311, opcional) guarda as sequências salvas, na ordem em que foram salvas: um `id`, criado pela `ui/`, um nome de até 60 caracteres e os passos da US-310 (posições e figura; sem posições é uma pausa). Cada sequência é lida sozinha, por `readSequences`: uma ilegível some da lista, mas fica no documento como estava, para não ser apagada ao salvar de novo. Se a lista inteira estiver ilegível, ela recomeça vazia, e o resto do progresso continua. `settings` guarda só o que o usuário escolheu (US-306, US-307, volume e seletor de instrumento): um campo ausente ou com valor desconhecido usa o padrão do app.

### 4.4 Digitação de acorde (dado curado)
Digitações ficam em `content/voicings/`, escritas à mão (decisão do PO), e são validadas contra `core/chord` por teste.
```json
{
  "id": "c-major-open",
  "chord": { "root": "C", "type": "major" },
  "instruments": ["guitar-6-standard", "acoustic-steel-standard", "classical-nylon-standard"],
  "frets": [0, 1, 0, 2, 3, null],
  "fingers": [null, 1, null, 2, 3, null]
}
```
`frets` e `fingers` seguem a numeração das cordas (posição 0 do array = corda 1, a mais fina); `null` em `frets` é corda muda, `0` é corda solta. O `id` segue o nome do arquivo, em kebab-case. O `lessons/` (`loadVoicings`) confere cada arquivo ao carregar, para cada instrumento citado, com `voicingProblem` de `core/fretboard`: todas as notas soam dentro do acorde, a raiz está presente e há um traste e um dedo por corda. Um arquivo com problema gera `InvalidContentError`, então o teste que carrega todos os arquivos é a conferência da US-303.

### 4.5 Exercício de prática (dado)
Enquanto as lições não existem, a aba Praticar lê `content/practice/`, um arquivo por exercício, com o mesmo `{ type, params }` das lições (§4.2). O `lessons/` carrega e valida esses arquivos, como faz com os instrumentos.
```json
{
  "id": "find-note-string-3",
  "order": 1,
  "title": "Notas naturais na corda 3",
  "type": "find-note",
  "params": { "strings": [3], "notes": "natural" }
}
```
Campos: `order` (posição na lista), `title` e o par `type`/`params`, validado por tipo. Parâmetros do `find-note`: `strings` (opcional; todas as cordas se faltar), `notes` (`natural` ou `all`, que inclui sustenidos e bemóis nas duas grafias) e `maxFret` (opcional; 12 se faltar). Parâmetros dos `identify-*`: `pool` (ao menos 4 nomes diferentes: intervalos de `m2` a `P8`, tipos de escala ou tipos de acorde, conforme o tipo), `roots` (`natural`, o padrão, ou `all`) e `maxFret` (opcional; até onde vai a tônica). Parâmetros do `metronome-drill`: `root`, `scale`, `value` (`quarter`, `eighth` ou `sixteenth`), `startBpm`, `step` (quanto o BPM sobe) e `frets` (opcional; o trecho do braço a mostrar, como `[2, 5]`). Os exercícios de ouvido (US-604, decisão 95), `ear-interval` e `ear-chord`, têm os mesmos parâmetros de `identify-interval` e `identify-chord` e usam as mesmas perguntas (`earInterval` e `earChord` em `exercises/identify.ts`, só com outro `id`); o `IdentifyPlayer` toca o som a cada pergunta e esconde o braço até a resposta.

## 5. Fluxo exemplo: "Tocar a escala maior de Sol"
1. `ui/` pede a `core/scale` a escala `G major` → `Scale`, com a lista de `Note` (sem oitava).
2. `core/fretboard` mapeia as notas para posições no instrumento ativo; cada posição tem seu `Pitch` (com oitava).
3. `ui/Fretboard` destaca as posições.
4. Ao clicar em "Ouvir", `ui/` chama `audio.playSequence(pitches)`.
5. `AudioEngine` converte `Pitch` em frequência e agenda a reprodução.

## 6. Decisões-chave
Ver `docs/adr/`. Resumo: PWA (0001), TypeScript (0002), conteúdo em dados (0003), instrumento como dado (0004), biblioteca de tab/partitura a decidir após spike (0005), áudio via Web Audio API (0006), desktop como shell sobre a mesma base web (0007, shell a definir após SP-04), notação em letras e solfejo (0008), repositório público e licença (0009: código MIT, conteúdo em aberto), hospedagem no GitHub Pages (0010), instalação e modo offline com `vite-plugin-pwa` (0011).

## 7. Estrutura de pastas (alvo)
Ver `docs/10-convencoes.md`.

## 8. Evolução prevista
- **R1:** `platform/` com `storage` e `capabilities` (web e em memória para testes), `core/notation`, `core/rhythm`, `core/harmony` básico (graus e I–IV–V), primeira caixa da pentatônica, digitações curadas, instrumentos guitarra e violão.
- **R1.1:** sequências do usuário (`AudioEngine` toca uma sequência de grupos de notas) e metrônomo de pêndulo no visual Madeira.
- **R2:** `harmony` completo, 5 caixas e CAGED, `ScoreView`/`TabView` (com a alphaTab, ADR-0005, só em `ui/score/` e atrás de `ScoreRenderer`; abre Guitar Pro e MusicXML), `FileService` web, conteúdo intermediário, afinador com detecção de altura em `audio/` (`PitchDetector`).
- **R3:** shell desktop para macOS e Windows (ADR-0007), exportar/importar progresso, `FileService` desktop e `MidiService`.
- **R4:** baixo e afinações (só dados), detecção de nota nos exercícios (com o `PitchDetector` do afinador), exercícios de ouvido.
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
