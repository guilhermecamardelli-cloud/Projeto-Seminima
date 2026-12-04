# 08 — Glossário do Domínio

Termo em português (na interface) → **nome no código (inglês)**.

## Fundamentos
- **Nota** → `Note`: uma das 7 letras (C D E F G A B), com acidente opcional.
- **Altura (pitch)** → `Pitch`: nota + oitava (ex.: E2). Pode ser convertida em número MIDI e frequência.
- **Semitom** → `semitone`: menor distância entre duas notas na afinação ocidental (1 traste na guitarra).
- **Tom** → `whole tone`: 2 semitons.
- **Oitava** → `octave`: intervalo de 12 semitons; mesma nota, mais aguda/grave.
- **Acidente**: sustenido (♯, +1 semitom), bemol (♭, −1), dobrado sustenido/bemol.
- **Enarmonia** → `enharmonic`: notas com nomes diferentes e mesma altura (C♯ = D♭). A **grafia** correta depende do contexto (tonalidade).
- **Número MIDI**: inteiro que representa a altura; C4 = 60, A4 = 69.
- **Frequência de referência**: A4 = 440 Hz (configurável no futuro).

## Intervalos
- **Intervalo** → `Interval`: distância entre duas notas, descrita por **número** (2ª, 3ª, 4ª...) e **qualidade** (justo, maior, menor, aumentado, diminuto).
- Exemplos: 2ª menor = 1 semitom; 2ª maior = 2; 3ª menor = 3; 3ª maior = 4; 4ª justa = 5; trítono (4ª aum./5ª dim.) = 6; 5ª justa = 7; 6ª menor = 8; 6ª maior = 9; 7ª menor = 10; 7ª maior = 11; 8ª justa = 12.

## Escalas
- **Tônica** → `root`: nota de partida/centro tonal.
- **Escala** → `Scale`: sequência de notas definida por uma **fórmula** de intervalos a partir da tônica.
- **Grau** → `degree`: posição da nota na escala (1º, 2º, ... 7º).
- **Escala maior**: T-T-S-T-T-T-S (T = tom, S = semitom). Intervalos: 1, 2, 3, 4, 5, 6, 7.
- **Escala menor natural**: T-S-T-T-S-T-T. Graus: 1, 2, ♭3, 4, 5, ♭6, ♭7.
- **Menor harmônica**: menor natural com 7ª maior.
- **Menor melódica** (ascendente): menor com 6ª e 7ª maiores.
- **Pentatônica maior**: 1, 2, 3, 5, 6. **Pentatônica menor**: 1, ♭3, 4, 5, ♭7.
- **Escala de blues**: pentatônica menor + ♭5 ("blue note").
- **Modo** → `Mode`: escala obtida começando por outro grau de uma escala-mãe. Modos da escala maior: jônio (I), dórico (II), frígio (III), lídio (IV), mixolídio (V), eólio (VI), lócrio (VII).

## Acordes
- **Acorde** → `Chord`: três ou mais notas soando juntas.
- **Tríade** → `triad`: raiz + 3ª + 5ª. Tipos: **maior** (1-3-5), **menor** (1-♭3-5), **diminuta** (1-♭3-♭5), **aumentada** (1-3-♯5).
- **Tétrade** → `seventh chord`: tríade + 7ª. Ex.: **dominante 7** (1-3-5-♭7), **maj7** (1-3-5-7), **m7** (1-♭3-5-♭7), **m7(♭5)** (1-♭3-♭5-♭7).
- **Inversão** → `inversion`: quando a nota mais grave não é a raiz.
- **Arpejo** → `arpeggio`: notas do acorde tocadas em sequência.
- **Campo harmônico** → `harmonic field`: acordes formados sobre cada grau de uma escala.
- **Função harmônica**: tônica (I), subdominante (IV), dominante (V).
- **Progressão** → `progression`: sequência de acordes (ex.: I–V–vi–IV).

## Instrumento
- **Corda** → `string`: numerada de 1 (mais fina/aguda) a N (mais grossa/grave).
- **Traste** → `fret`: 0 = corda solta (`open`); cada traste sobe 1 semitom.
- **Afinação** → `tuning`: notas das cordas soltas. Guitarra padrão (da 6ª à 1ª): E2 A2 D3 G3 B3 E4. Baixo 4 cordas: E1 A1 D2 G2. Violão: mesma afinação da guitarra.
- **Posição** → `FretPosition`: par (corda, traste).
- **Caixa/posição de escala** → `box/position`: padrão de digitação da escala numa região do braço (ex.: 5 caixas da pentatônica; sistema CAGED para acordes).
- **Tablatura (tab)**: notação que indica corda e traste em linhas, em vez de alturas.
- **Partitura / pauta**: notação em cinco linhas com claves; a guitarra soa uma oitava abaixo da escrita (clave de sol transposta).

## Ritmo
- **BPM**: batidas por minuto. **Compasso** → `time signature`: ex.: 4/4. **Figuras**: semínima, colcheia, semicolcheia, tercina.
- **Metrônomo** → `metronome`.

## Técnicas (resumo)
- **Palhetada alternada** (`alternate picking`), **legato** (hammer-on/pull-off), **slide**, **bend** (empurrar a corda), **vibrato**, **palm mute**, **tapping**, **hybrid picking**.

## Domínio do app
- **Lição** → `Lesson`; **Nível** → `Level` (beginner/intermediate/advanced); **Exercício** → `Exercise`; **Tipo de exercício** → `ExerciseType`; **Progresso** → `Progress`.

## Notação e convenções adotadas (decisões do PO)
- **Notação de exibição** → `NotationStyle`: `letters` (C, D, E, F, G, A, B) ou `solfege` (Dó, Ré, Mi, Fá, Sol, Lá, Si). O código sempre usa letras; a conversão é só de exibição (ADR-0008).
- **Numeração das cordas:** 1 = mais fina (aguda), N = mais grossa (grave).
- **Referências:** Dó central = C4 (MIDI 60); Lá = 440 Hz (A4).
- **Pauta de guitarra e violão:** escrita uma oitava **acima** do som real. O núcleo guarda a altura real; a pauta aplica a transposição na exibição.
- **Grafia dos acidentes:** sustenido ou bemol conforme a tonalidade (G maior tem F♯, não G♭), cada letra aparecendo uma vez na escala.
- **Violão:** de nylon (clássico) e de aço; no modelo, são definições de instrumento com a mesma afinação padrão da guitarra e dados próprios.

> Regra: ao criar um conceito novo no código, adicione primeiro a entrada aqui.
