# 08 — Glossário do Domínio

Termo em português (na interface) → **nome no código (inglês)**.

## Fundamentos
- **Nota** → `Note`: uma das 7 letras (C D E F G A B), com acidente opcional.
- **Altura (pitch)** → `Pitch`: nota + oitava (ex.: E2). Pode ser convertida em número MIDI e frequência.
- **Semitom** → `semitone`: menor distância entre duas notas na afinação ocidental (1 traste na guitarra).
- **Tom** → `whole tone`: 2 semitons.
- **Oitava** → `octave`: intervalo de 12 semitons; mesma nota, mais aguda/grave.
- **Cent** → `cents`: centésimo de semitom. O afinador diz quantos cents a corda está abaixo ou acima da nota (US-405).
- **Afinador** → `TunerPanel`, `core/tuning`: ouve a corda pelo microfone e diz se ela está baixa, afinada ou alta (ADR-0012).
- **Letra** → `Letter`: o nome natural da nota, sem acidente (C D E F G A B).
- **Acidente** → `Accidental`: sustenido (♯, +1 semitom), bemol (♭, −1), dobrado sustenido (+2) e dobrado bemol (−2). No código é o número de semitons (−2 a +2); em texto, `#`, `b`, `##`, `bb`.
- **Classe de altura** → `PitchClass`: a nota sem oitava nem grafia, de 0 (C) a 11 (B). Duas notas são enarmônicas quando têm a mesma classe de altura.
- **Enarmonia** → `enharmonic`: notas com nomes diferentes e mesma altura (C♯ = D♭). A **grafia** correta depende do contexto (tonalidade).
- **Número MIDI** → `midi`: inteiro de 0 a 127 que representa a altura; C4 = 60, A4 = 69. Não guarda a grafia: ao converter MIDI em nota, escolhe-se sustenidos ou bemóis (`AccidentalPreference`).
- **Oitava da grafia**: a oitava acompanha a letra, não o som: B♯3 soa como C4 e C♭4 soa como B3.
- **Frequência de referência**: A4 = 440 Hz (configurável no futuro).

## Intervalos
- **Intervalo** → `Interval`: distância entre duas notas, descrita por **número** (2ª, 3ª, 4ª...) e **qualidade** (justo, maior, menor, aumentado, diminuto).
- Exemplos: 2ª menor = 1 semitom; 2ª maior = 2; 3ª menor = 3; 3ª maior = 4; 4ª justa = 5; trítono (4ª aum./5ª dim.) = 6; 5ª justa = 7; 6ª menor = 8; 6ª maior = 9; 7ª menor = 10; 7ª maior = 11; 8ª justa = 12.
- **Número do intervalo** → `number`: quantas letras o intervalo abrange, contando as duas pontas (C→E = C, D, E = 3ª). Por isso C→F♯ é 4ª aumentada e C→G♭ é 5ª diminuta, embora soem igual.
- **Qualidade** → `IntervalQuality`: `perfect` (justa), `major` (maior), `minor` (menor), `augmented` (aumentada), `diminished` (diminuta). Uníssono, 4ª, 5ª e 8ª são justos; 2ª, 3ª, 6ª e 7ª são maiores ou menores. Qualidades duplamente aumentadas ou diminutas ficam fora do modelo.
- **Abreviação do intervalo**: qualidade + número, usada no código e nos dados: `P5`, `M3`, `m3`, `A4`, `d5` (`M` maior, `m` menor). Na interface aparece o nome por extenso (3ª maior).
- **Uníssono** → `P1`: a mesma nota, 0 semitons.
- **Intervalo composto** → `compound interval`: maior que uma oitava (9ª, 10ª...).
- **Transpor** → `transpose`: levar uma nota a outra por um intervalo, mantendo a grafia correta (F♯ + 7ª maior = E♯).

## Escalas
- **Tônica** → `root`: nota de partida/centro tonal.
- **Escala** → `Scale`: sequência de notas definida por uma **fórmula** de intervalos a partir da tônica.
- **Fórmula da escala** → `ScaleFormula`: os intervalos da tônica até cada nota, começando no uníssono (maior: `P1 M2 M3 P4 P5 M6 M7`).
- **Tipo de escala** → `ScaleType`: `major`, `natural-minor`, `harmonic-minor`, `melodic-minor`, `major-pentatonic`, `minor-pentatonic`, `blues`. São os ids usados também em `content/`.
- **Nota da escala** → `ScaleNote`: a nota com a grafia da escala e o intervalo até a tônica. Como um traste não tem grafia, `findInScale` a procura pelo som: A♯ encontra o B♭ de F maior.
- **Tônicas usuais** → `ROOT_NOTES`: as 17 oferecidas na interface, com as 7 naturais e as duas grafias de cada tecla preta (C♯ e D♭).
- **Escala relativa** → `relativeScale`: maior e menor com as mesmas notas e tônicas diferentes (C maior e A menor).
- **Grau** → `degree`: posição da nota na escala (1º, 2º, ... 7º).
- **Grau em relação à tônica** → `chromaticInterval` + `formatDegree`: quando não há escala escolhida, cada um dos 12 sons recebe um grau comparado com a escala maior da tônica: 1, ♭2, 2, ♭3, 3, 4, ♭5, 5, ♭6, 6, ♭7, 7. Com uma escala ou acorde, vale a grafia da fórmula (♯4 ou ♭5).
- **Escala maior**: T-T-S-T-T-T-S (T = tom, S = semitom). Intervalos: 1, 2, 3, 4, 5, 6, 7.
- **Escala menor natural**: T-S-T-T-S-T-T. Graus: 1, 2, ♭3, 4, 5, ♭6, ♭7.
- **Menor harmônica**: menor natural com 7ª maior.
- **Menor melódica** (ascendente): menor com 6ª e 7ª maiores. O app usa essa forma subindo e descendo.
- **Pentatônica maior**: 1, 2, 3, 5, 6. **Pentatônica menor**: 1, ♭3, 4, 5, ♭7.
- **Escala de blues**: pentatônica menor + ♭5 ("blue note").
- **Modo** → `Mode`: escala obtida começando por outro grau de uma escala-mãe (`createMode`, US-105; a escala-mãe é `parent`: Ré dórico vem de Dó maior). Modos da escala maior: jônio (I), dórico (II), frígio (III), lídio (IV), mixolídio (V), eólio (VI), lócrio (VII).

## Acordes
- **Acorde** → `Chord`: três ou mais notas soando juntas.
- **Tríade** → `triad`: raiz + 3ª + 5ª. Tipos: **maior** (1-3-5), **menor** (1-♭3-5), **diminuta** (1-♭3-♭5), **aumentada** (1-3-♯5).
- **Tétrade** → `seventh chord`: tríade + 7ª. Ex.: **dominante 7** (1-3-5-♭7), **maj7** (1-3-5-7, exibido como **7M**), **m7** (1-♭3-5-♭7), **m7(♭5)** (1-♭3-♭5-♭7), **dim7** (1-♭3-♭5-♭♭7, o vii da menor harmônica: G♯dim7 em Lá menor).
- **Raiz (fundamental)** → `root`: nota que dá nome ao acorde. Nas escalas, o mesmo campo `root` é a tônica.
- **Fórmula do acorde** → `ChordFormula`: os intervalos da raiz até cada nota, começando no uníssono (maior: `P1 M3 P5`).
- **Tipo de acorde** → `ChordType`: `major`, `minor`, `diminished`, `augmented`, `7`, `maj7`, `m7`, `m7b5`. São os ids usados também em `content/`.
- **Cifra** → `chord symbol`: nome escrito do acorde (C, Am7, C7M). Ver a convenção de cifras abaixo.
- **Notas livres** → `FreeNotes`: posições que o usuário marca no braço sem escala, acorde nem exercício, na ordem em que tocou nelas.
- **Digitação** → `ChordVoicing`: forma concreta de tocar um acorde no braço (traste por corda, cordas mudas, dedos). No app, são dados curados em `content/voicings/`. **Corda muda** (`null` em `frets`, × no braço) não é tocada; **corda solta** (`0`) soa sem apertar traste. **Dedo** → `finger`: 1 é o indicador, 4 o mínimo.
- **Inversão** → `inversion`: quando a nota mais grave não é a raiz.
- **Arpejo** → `arpeggio`: notas do acorde tocadas em sequência.
- **Tonalidade** → `Key`: tônica + modo (maior ou menor) que organiza as notas e acordes de uma música (ex.: Sol maior).
- **Grau do acorde / numeral romano** → `RomanNumeral`: posição do acorde na tonalidade (I, ii, iii, IV, V, vi, vii°); maiúsculo = maior, minúsculo = menor, ° = diminuto.
- **Campo harmônico** → `HarmonicField`: acordes formados sobre cada grau de uma escala, com tríade e tétrade (US-105). No tom menor, a menor natural, mais o V e o vii° emprestados da menor harmônica (`borrowed`, decisão 63). **Numeral da tétrade**: em estilo popular, o grau em maiúscula, um ♭ quando o grau está abaixo do da escala maior e a qualidade do acorde: I7M, IIm7, V7, VIIm7(♭5), ♭III7M, ♭VII7, com o 7M da cifra (decisões 65 e 70). As tríades continuam no estilo clássico (ii, vii°).
- **Acorde do grau** → `DegreeChord`: o acorde formado sobre um grau da tonalidade, com o grau (1 a 7) e o numeral romano. No R1, só as tríades da tonalidade maior (`majorKeyTriads`). O numeral usa ° para diminuto, mas o símbolo do acorde continua "dim" (Bdim é o vii° de Dó maior).
- **I–IV–V** → `oneFourFive`: os acordes dos graus I, IV e V, base da primeira progressão (G maior → G, C, D).
- **Função harmônica** → `HarmonicFunction`: tônica (I), subdominante (IV), dominante (V). Os outros graus seguem Chediak (decisão 64). Maior: tônica I, iii, vi; subdominante ii, IV; dominante V, vii°. Menor: tônica i, III; subdominante ii°, iv, VI; dominante v, VII e os emprestados V e vii°.
- **Progressão** → `progression`: sequência de acordes (ex.: I–V–vi–IV).

## Instrumento
- **Braço** → `Fretboard`: o desenho das cordas e trastes na tela, com a corda 1 em cima, como na tablatura.
- **Rótulo** → `label`: o que aparece escrito em cada nota do braço: nome, grau ou nada.
- **Instrumento** → `InstrumentDefinition`: cordas, afinação, número de trastes e marcações, definidos em `content/instruments/` (ADR-0004).
- **Marcação** → `marker`: traste com o desenho no braço (3, 5, 7, 9, 12...).
- **Corda** → `string`: numerada de 1 (mais fina/aguda) a N (mais grossa/grave).
- **Traste** → `fret`: 0 = corda solta (`open`); cada traste sobe 1 semitom.
- **Afinação** → `tuning`: notas das cordas soltas. Guitarra padrão (da 6ª à 1ª): E2 A2 D3 G3 B3 E4. Baixo 4 cordas: E1 A1 D2 G2. Violão: mesma afinação da guitarra.
- **Posição** → `FretPosition`: par (corda, traste). Cada posição tem uma só altura (`pitchAt`), mas uma altura pode ter várias posições (`positionsOf`).
- **Caixa/posição de escala** → `ScaleBox`: padrão de digitação da escala numa região do braço (ex.: 5 caixas da pentatônica; sistema CAGED para acordes). A **caixa 1** da pentatônica ocupa 4 trastes a partir da tônica menor na corda mais grossa; a pentatônica maior usa a mesma caixa da sua relativa menor. As **5 caixas** (`pentatonicBoxes`) começam cada uma numa nota da pentatônica menor, na corda mais grossa, com duas notas por corda (US-304).
- **CAGED** → `cagedVoicings`: as cinco formas de um acorde maior pelo braço (C, A, G, E, D), cada uma a digitação aberta daquela letra levada até a tônica escolhida (`moveVoicing`); o dedo em pestana faz o papel das cordas soltas (US-304, decisão 75).
- **Tablatura (tab)**: notação que indica corda e traste em linhas, em vez de alturas.
- **Partitura / pauta**: notação em cinco linhas com claves; a guitarra soa uma oitava abaixo da escrita (clave de sol transposta).

## Ritmo
- **BPM**: batidas por minuto. **Tempo (batida)** → `beat`: a unidade de pulso contada pelo metrônomo.
- **Compasso** → `TimeSignature`: ex.: 4/4 (4 tempos, a semínima vale 1 tempo); o primeiro tempo é acentuado.
- **Figura** → `NoteValue`: duração relativa ao tempo. Em x/4: **semibreve** = 4 tempos, **mínima** = 2, **semínima** = 1, **colcheia** = 1/2, **semicolcheia** = 1/4; **tercina** fica para depois do R1.
- **Sequência** → `NoteSequence`: passos montados pelo usuário no braço e tocados um depois do outro (US-310). **Passo** → `SequenceStep`: uma ou mais notas que soam juntas, com a sua figura. **Pausa** → um passo sem notas: só o tempo da figura, em silêncio. **Sequência salva** → `SavedSequence`: uma sequência guardada no progresso com um nome (US-311). **Compasso escrito** → `Bar`: as figuras de um compasso da tablatura (US-701). **Figura escrita** → `WrittenNote`: um passo, ou um pedaço dele, num compasso. **Ligadura** → `tied`: a figura continua as notas da anterior, sem tocá-las de novo.
- **Subdivisão** → `Subdivision`: quantos cliques do metrônomo por tempo (1, 2 ou 4).
- **Clique** → `Click`: cada som do metrônomo. Pode ser o acento (`accent`, abre o compasso), um tempo (`beat`) ou uma subdivisão (`subdivision`, cai entre os tempos).
- **Metrônomo** → `metronome`.
- **Treino com metrônomo** → `metronomeDrill`: uma escala com o andamento subindo a cada **rodada** (`DrillRound`) bem-sucedida. **Contagem** → `countIn`: o compasso de cliques antes de tocar. **Recorde** → `bestBpm`: o maior BPM com "consegui" em cada treino.

## Técnicas (resumo)
- **Palhetada alternada** (`alternate picking`), **legato** (hammer-on/pull-off), **slide**, **bend** (empurrar a corda), **vibrato**, **palm mute**, **tapping**, **hybrid picking**.

## Domínio do app
- **Lição** → `Lesson`; **Currículo** → `Curriculum` (módulos e lições em ordem); **Módulo** → `LessonModule`; **Objetivo** → `goal`; **Pré-requisito** → `prerequisites` (sugestão, não bloqueio); **Forma de intervalo** → `intervalShapeNote` (onde a outra nota fica sob a mesma mão); **Marcador de nota/acorde** → `{note:C#}`, `{chord:A:m7}` no texto da lição; **Nível** → `Level` (beginner/intermediate/advanced); **Exercício** → `Exercise`; **Tipo de exercício** → `ExerciseType`; **Pergunta** → `Question`; **Resposta** → `Answer`; **Resultado** → `Result` (certo ou errado, e o que foi tocado); **Solução** → `Solution` (a resposta certa, para mostrar); **Placar da sessão** → `SessionScore` (acertos e respostas, do zero a cada exercício); **Exercício de prática** → `PracticeExercise` (um arquivo de `content/practice/`); **Achar a nota** → `find-note`; **Identificar intervalo, escala ou acorde** → `identify-interval`, `identify-scale`, `identify-chord`; **Opções** → `options` (as 4 respostas mostradas); **Conjunto de opções** → `pool` (os nomes de onde vêm a resposta e as opções erradas); **Posição de mão** → a região de uma casa abaixo a três acima da tônica, onde escala e acorde são mostrados; **Progresso** → `Progress`.
- **Sequência de dias** → `streak`: dias seguidos em que o usuário concluiu ao menos uma lição ou deu 10 respostas (decisão 45). **Pontuação** → `score`: total de pontos por respostas corretas.
- **Motor de som** → `AudioEngine`: toca notas, acordes, sequências e o metrônomo. A interface só conhece este contrato (ADR-0006).
- **Andamento** → `bpm`: a velocidade do metrônomo, de 30 a 240 BPM (`MIN_BPM`, `MAX_BPM`). **Nome de andamento** → `TempoMarking`: o termo italiano de uma faixa de BPM, de Largo a Prestissimo (US-308). **Pêndulo** → `Pendulum`: o metrônomo clássico desenhado no visual Madeira, com o **peso** que sobe para os andamentos lentos.
- **Progresso** → `Progress`: o documento salvo no dispositivo, com lições concluídas, estatísticas e configurações; **Repositório de progresso** → `ProgressRepository` (carrega e salva). **Estatísticas de exercício** → `exerciseStats`: respostas e acertos por tipo de exercício.
- **Configurações** → `UserSettings` (campo `settings` do progresso): estilo de notação, instrumento ativo, volume, visual.
- **Visual** → `Theme`: a aparência do app, `measure` (Compasso) ou `wood` (Madeira).
- **Serviços de plataforma** → `PlatformServices`: tudo o que o app pede ao ambiente onde roda (navegador ou desktop), na camada `platform/` (ADR-0007).
- **Armazenamento** → `KeyValueStore`: guarda textos por chave e os mantém ao fechar o app. Falha (bloqueado ou cheio) vira `StorageError`.
- **Capacidades** → `Capabilities`: o que a plataforma atual oferece (tipo, diálogos de arquivo nativos, MIDI); a interface consulta para mostrar ou esconder recursos.

## Notação e convenções adotadas (decisões do PO)
- **Notação de exibição** → `NotationStyle`: `letters` (C, D, E, F, G, A, B) ou `solfege` (Dó, Ré, Mi, Fá, Sol, Lá, Si). O código sempre usa letras; a conversão é só de exibição (ADR-0008).
- **Convenção de cifras:** no solfejo, só a raiz muda e o sufixo fica igual (Am7 → Lám7, F♯7 → Fá♯7, Bm7(♭5) → Sim7(♭5)). O acorde maior com sétima maior é exibido como **7M** nos dois estilos (C7M, Dó7M); no código o tipo é `maj7`. Tríade diminuta: **dim** (Bdim); aumentada: **aug** (Caug). O símbolo ° fica só nos numerais romanos (vii°), porque em cifra costuma indicar a tétrade diminuta.
- **Numeração das cordas:** 1 = mais fina (aguda), N = mais grossa (grave).
- **Referências:** Dó central = C4 (MIDI 60); Lá = 440 Hz (A4).
- **Pauta de guitarra e violão:** escrita uma oitava **acima** do som real. O núcleo guarda a altura real; a pauta aplica a transposição na exibição.
- **Grafia dos acidentes:** sustenido ou bemol conforme a tonalidade (G maior tem F♯, não G♭), cada letra aparecendo uma vez na escala.
- **Violão:** de nylon (clássico) e de aço; no modelo, são definições de instrumento com a mesma afinação padrão da guitarra e dados próprios: aço com 20 trastes (`acoustic-steel-standard`) e nylon com 19 (`classical-nylon-standard`). No nylon, que em geral não tem desenho na frente do braço, as marcações são pontos de orientação (5, 7, 9 e 12).

> Regra: ao criar um conceito novo no código, adicione primeiro a entrada aqui.
