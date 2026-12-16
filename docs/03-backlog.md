# 03 — Backlog do Produto

Formato: **ID — Como [persona], quero [ação], para [benefício].** + critérios de aceite (CA).
Prioridade: **M** = MVP (Release 1), **R1.1** = complemento do MVP, antes do R2 (Sprint 8), **R2 a R5** = releases posteriores (R2 leitura de tab/partitura, intermediário e afinador; R3 desktop; R4 baixo, ouvido e avançado; R5 piano). Estimativa em pontos (tamanho relativo: 1, 2, 3, 5, 8).

---

## Épico E1 — Núcleo de teoria musical
Base de tudo. Sem interface.

**US-101 (M, 5)** — Como desenvolvedor, quero um modelo de **notas e alturas** (com sustenidos/bemóis e oitava), para representar qualquer som.
- CA: converte nota ↔ número MIDI; trata enarmonia (C#/Db); testes cobrem as 12 notas e oitavas 0–8.

**US-102 (M, 3)** — Como desenvolvedor, quero **intervalos** (distância, qualidade, nome), para construir escalas e acordes.
- CA: calcula intervalo entre duas notas; nomeia (3ª maior, 5ª justa etc.); testes de todos os intervalos dentro da oitava.

**US-103 (M, 5)** — Como desenvolvedor, quero gerar **escalas** a partir de tônica + fórmula, para uso em todo o app.
- CA: gera maior, menor natural, harmônica, melódica, pentatônicas maior/menor e blues; grafia correta (ex.: F# maior tem E#); testes por escala em ao menos 5 tônicas.

**US-104 (M, 5)** — Como desenvolvedor, quero gerar **acordes** (tríades e tétrades), para mostrar e exercitar.
- CA: maior, menor, diminuto, aumentado, 7, maj7, m7, m7b5; nomes e notas corretos; testes.

**US-106 (M, 3)** — Como desenvolvedor, quero um modelo de **ritmo básico** (figuras, compasso e duração em BPM), para o metrônomo, o treino com metrônomo e o módulo 5 do currículo.
- CA: figuras semínima, colcheia e semicolcheia como frações do tempo (1, 1/2, 1/4) em compassos x/4; compassos 2/4, 3/4 e 4/4 com número de tempos e tempo acentuado; dada uma figura e um BPM, devolve a duração em segundos (ex.: semínima a 60 BPM = 1 s; colcheia a 120 BPM = 0,25 s); subdivisão do tempo para o metrônomo (1, 2 ou 4 cliques por tempo); fica em `core/rhythm`, sem áudio; testes.

**US-107 (M, 3)** — Como desenvolvedor, quero os **acordes e graus de uma tonalidade maior** (com foco em I–IV–V), para as lições de graus, tonalidade e primeira progressão.
- CA: dada uma tonalidade maior, devolve as tríades de cada grau com numeral romano (I, ii, iii, IV, V, vi, vii°) e grafia correta; atalho para I–IV–V (ex.: G maior → G, C, D); funciona nas 12 tonalidades maiores com a grafia da escala (ex.: F♯ maior → F♯, B, C♯); fica em `core/harmony`; testes em ao menos 5 tonalidades. Tétrades por grau, funções harmônicas, modos e tonalidades menores ficam na US-105 (R2).

**US-105 (R2, 5)** — Como desenvolvedor, quero **modos** (jônio a lócrio) e o **campo harmônico completo**.
- CA: dado tom (maior ou menor), devolve os 7 graus com tríades e tétrades e suas funções (tônica, subdominante, dominante); modos gerados a partir da escala-mãe. Amplia a US-107.

---

## Épico E2 — Modelo de instrumentos
**US-201 (M, 5)** — Como desenvolvedor, quero um **modelo de instrumento como dados** (cordas, afinação, nº de trastes), para suportar vários instrumentos.
- CA: guitarra 6 cordas afinação padrão definida em dados; dada (corda, traste) devolve a nota e vice-versa; adicionar afinação nova não exige mudar código; testes.

**US-202 (R4, 3)** — Quero afinações alternativas (Drop D, DADGAD, meio tom abaixo).
- Feita na reta final (decisão 94): as três afinações são guitarras de dados (`guitar-6-drop-d`, `guitar-6-dadgad`, `guitar-6-half-step-down`), no seletor logo depois da afinação padrão. Não herdam as digitações da afinação padrão; as lições aparecem na guitarra padrão, como no baixo (decisão 93); o afinador e as notas de referência usam as cordas da afinação escolhida.
**US-203 (M, 2)** — Como Guilherme, quero o **violão** (aço e nylon) como instrumento, para estudar no meu violão também.
- CA: definido só por dados (mesmo modelo da guitarra, com as particularidades do instrumento); testes de mapeamento posição ↔ nota. A seleção na interface e o braço ficam na US-301; o áudio, na US-401; as digitações de acordes, na US-303.

**US-205 (R4, 3)** — Quero o **baixo** (4 e 5 cordas) como instrumento.
- Feita na reta final (decisão 93): baixo de 4 cordas (G2 D2 A1 E1, 20 casas) e de 5 cordas (com B0, 24 casas), só por dados. No seletor, os instrumentos com mais cordas vêm primeiro. As lições foram escritas para seis cordas na afinação padrão: com o baixo escolhido, elas aparecem na guitarra, com um aviso. Acordes no baixo mostram que não há digitação.
**US-204 (R5, 8)** — Quero piano/teclado como instrumento, com modelo de teclas.
- Feita na reta final (decisão 99): teclado de 61 teclas e piano de 88 como dados (`family: "keyboard"`); escolhidos no Explorar, mostram escalas e acordes nas teclas, com nome ou grau, e cada tecla toca a nota. As abas que dependem de cordas mostram a guitarra padrão e avisam nas lições.

---

## Épico E3 — Braço interativo
**US-301 (M, 5)** — Como Guilherme, quero ver o **braço da guitarra** na tela com todas as notas, para me localizar.
- CA: mostra 6 cordas e 12+ trastes; rótulos de notas liga/desliga (nome, grau ou nada); destaca marcações (3, 5, 7, 9, 12); funciona em tela de celular (rolável) e desktop; guitarra ou violão selecionável na interface, e o braço acompanha a escolha.

**US-302 (M, 3)** — Quero **destacar uma escala** no braço escolhendo tônica e tipo, para ver os padrões.
- CA: tônica destacada; demais notas da escala em outra cor; muda ao trocar tônica/escala; as notas fora da escala somem; nomes com a grafia da escala (F maior tem B♭, não A♯); sem rótulos, o padrão da escala continua visível.

**US-303 (M, 3)** — Quero **ver um acorde** no braço (digitação) escolhendo tipo e raiz.
- CA: no Explorar, a escolha "Mostrar: Escala ou Acorde" (decisão 30); mostra ao menos uma digitação por acorde do currículo iniciante (C, A, G, E, D, F, Am, Em, Dm, A7, B7, C7, D7, E7, G7; decisão 29); um acorde sem digitação mostra um aviso; indica cordas mudas e soltas; as digitações são **dados curados** em `content/voicings/` (decisão do PO), não geradas por algoritmo; um teste valida cada digitação contra `core/chord` (todas as notas pertencem ao acorde e a raiz está presente); digitações valem para guitarra e violão quando a afinação é a mesma; notas e cifras seguem a notação escolhida (US-306); botão toca o acorde com as notas da digitação mostrada.

**US-305 (M, 3)** — Como Guilherme, quero ver a **primeira caixa da pentatônica** (menor e maior) no braço, para a lição 3.5 do currículo.
- CA: dada a tônica, mostra a caixa 1 da pentatônica menor (tônica na corda 6) e a mesma forma como pentatônica maior da relativa; tônica destacada; a caixa é calculada por `core/fretboard` (notas da escala numa janela de trastes a partir da tônica), sem desenho fixo por tom; testes em ao menos 3 tônicas, incluindo uma que exige trastes acima do 12º ou volta para perto da pestana.

**US-304 (R2, 5)** — Quero ver **posições/caixas**: as **5 caixas** da pentatônica e o sistema **CAGED**. Amplia a US-305.

**US-306 (M, 3)** — Como Guilherme, quero **alternar a notação entre letras e solfejo** (C ou Dó), para ver as notas como eu preferir.
- CA: opção na interface, válida enquanto o app está aberto (salvar a escolha fica na US-901); vale para tudo o que já mostra nome de nota (braço, lista de tônicas e caixa); acordes, lições e exercícios respeitam a escolha nas histórias que os criam (US-303, US-501, US-601); `core/notation` já converte notas e cifras; padrão em letras; no solfejo só a raiz do acorde muda e o sufixo da cifra fica igual (Am7 → Lám7); acorde maior com sétima maior exibido como "7M" nos dois estilos (C7M, Dó7M); testes em `core/notation` (ADR-0008).

**US-307 (M, 2)** — Como Guilherme, quero **trocar o visual do app** entre **Compasso** (grid modular) e **Madeira** (orgânico) com uma chave, para estudar no clima que eu preferir.
- CA: a chave troca o visual inteiro (cores, letra, formas e desenho do braço) sem perder as escolhas da tela; padrão Compasso; substitui o modo claro/escuro; contraste adequado e layout usável a partir de 360 px nos dois; vale enquanto o app está aberto (salvar a escolha fica na US-901).

**US-308 (R1.1, 3)** — Como Guilherme, quero um **metrônomo clássico** no visual Madeira, com pêndulo e peso, para estudar no clima de um metrônomo de verdade.
- CA: só no visual Madeira; o Compasso continua com o painel atual; o pêndulo oscila no andamento escolhido e acompanha o relógio do som, sem sair do tempo depois de alguns minutos; o peso sobe e desce conforme o BPM; a escala mostra os nomes de andamento (por exemplo, Andante e Allegro); os controles da US-402 continuam disponíveis e acessíveis por teclado e leitor de tela; com "reduzir movimento" ligado no aparelho, o pêndulo não balança e o tempo é indicado de outra forma; usável a partir de 360 px; desenho original, sem marca nem cópia de um produto (ADR-0009).

**US-309 (M, 3)** — Como Guilherme, quero **marcar notas livremente no braço e ouvir**, sem ser um exercício, para experimentar ideias minhas.
- CA: no Explorar, a opção **Livre** em "Mostrar", ao lado de Escala e Acorde, sem pergunta, correção nem pontuação; o braço mostra o nome de todas as notas bem suave, e as marcadas ganham destaque (decisão 47); marco **uma, duas ou mais notas**, sem limite de quantidade, em qualquer corda e casa; tocar de novo numa nota marcada a desmarca, e um botão limpa todas; ouço as notas **juntas** ou **uma por uma**, na ordem em que marquei; várias notas na mesma corda são permitidas: tocam nos dois modos, e no modo "juntas" um aviso diz que o instrumento não faz isso; exemplo: corda 5 casa 5 com corda 4 casa 7 soa como o D5 (Ré e Lá); os nomes seguem a notação escolhida; funciona na guitarra e no violão; trocar de aba ou de visual não apaga as marcas.

**US-310 (R1.1, 5)** — Como Guilherme, quero **montar e tocar uma sequência** com as notas que eu marcar, para criar power chords em série, riffs e frases. Amplia a US-309.
- CA: cada passo tem **uma, duas ou mais notas** marcadas livremente no braço, e a mesma sequência pode misturar passos de tamanhos diferentes; cada passo tem a sua **figura** (semibreve, mínima, semínima, colcheia ou semicolcheia), que dá a duração sobre o andamento (decisão 51); um passo **sem notas** é uma pausa, também com figura (decisão 52); acrescento, edito, troco de ordem, duplico e apago passos; toco a sequência inteira num andamento escolhido, uma vez ou em repetição, com o passo atual destacado no braço; posso tocar junto com o metrônomo, no mesmo tempo; o `AudioEngine` passa a tocar uma sequência de grupos de notas com durações; os dados da sequência não dependem da tela, para aparecerem como tablatura no R2 (US-701); a sequência em montagem continua ao trocar de aba ou de visual, enquanto o app está aberto.
- Dividida no planejamento do Sprint 8 (decisão 53): salvar vem na US-311.

**US-312 (R2, 1)** — Como Guilherme, quero ser **avisado antes de perder passos não salvos** ao abrir uma sequência salva.
- CA: abrir uma sequência salva com passos no painel que não estão salvos pergunta antes se pode descartá-los; com o painel vazio, ou igual a uma sequência salva, abre sem perguntar; cancelar deixa o painel como estava. Ficou sem sprint (decisão 58) até entrar no S10 (decisão 67).

**US-311 (R1.1, 3)** — Como Guilherme, quero **salvar as minhas sequências** com um nome, para voltar a elas em outro dia.
- CA: salvo a sequência montada com um nome; vejo a lista das salvas, abro, renomeio e apago (com confirmação); as sequências continuam no dispositivo ao fechar o navegador, no mesmo documento do progresso (`progress/`, pelo `KeyValueStore`); uma sequência ilegível não apaga as outras nem o progresso.

**US-313 (R2.1, 3)** — Quero as **formas CAGED também nos acordes menores**, como já existem nos maiores (US-304).
- CA: as digitações abertas de Cm e Gm entram em `content/voicings/`, com as notas conferidas pelo núcleo; o seletor "Forma (CAGED)" aparece também para acordes menores, com as formas C, A, G, E e D movidas para a tônica escolhida; acordes de outros tipos continuam sem o seletor.
- Feita na reta final (decisão 91): Cm `x31013` e Gm `310033`, as formas mais comuns; o texto da forma diz a digitação aberta de origem ("a digitação aberta de Am").

---

## Épico E4 — Áudio
**US-401 (M, 5)** — Como Guilherme, quero **ouvir** notas, escalas e acordes, para associar som e teoria.
- CA: clicar numa nota do braço toca a nota correta; botão toca a escala subindo e descendo; o motor de som toca várias notas juntas (o botão que toca o acorde fica na US-303, onde se escolhe o acorde); volume ajustável; funciona com guitarra e violão.

**US-402 (M, 3)** — Quero um **metrônomo** com BPM ajustável e compasso.
- CA: 30–240 BPM; acento no tempo 1; sem atraso audível perceptível.

**US-405 (R2, 5)** — Como Guilherme, quero um **afinador** simples pelo microfone, para afinar o instrumento antes de estudar.
- CA: mostra a nota ouvida e se está baixa, afinada ou alta, para as cordas do instrumento escolhido; pede o microfone só quando abro o afinador e o desliga ao sair; nenhum áudio é gravado nem enviado; sem microfone ou sem permissão, um aviso explica. Depende do SP-03.

**US-406 (R3, 2)** — Como Guilherme, quero **ouvir a nota de cada corda solta** no afinador, para afinar de ouvido quando não tenho microfone.
- CA: um botão por corda do instrumento escolhido (dos dados do instrumento, ADR-0004), com o nome da nota na notação escolhida; tocar um botão faz a nota soar contínua até tocar de novo ou escolher outra corda; usa o volume do app; funciona sem microfone e sem pedir permissão (decisão 86).

**US-407 (R3, 2)** — Como Guilherme, quero o **afinador numa página própria**, para ver a nota e o ponteiro sem rolar a tela.
- CA: uma aba **Afinador** ao lado de Explorar, Praticar, Lições e Ler (decisão 87); a nota, a corda e o ponteiro no alto, sem rolar, também a 360 px; o afinador sai de baixo do metrônomo; o microfone desliga ao sair da aba; as notas de referência da US-406 ficam na mesma página.

**US-403 (R4, 3)** — Quero que os **exercícios reconheçam a nota** que eu toco, pelo microfone. Usa a detecção da US-405.
- Feita na reta final (decisão 96): no exercício de achar a nota (Praticar e lições), o botão "Responder tocando" liga o microfone; a nota conta quando três leituras seguidas concordam (~0,25 s), em qualquer oitava, como um toque na casa dela na corda pedida. Depois de cada resposta, o app espera 1,2 s antes de ouvir de novo, para a nota que ainda soa não responder a próxima. Recusado ou sem microfone, aparece o aviso e o toque no braço continua.
**US-404 (R4, 5)** — Quero **base de acompanhamento** (progressões) para tocar junto.
- Feita na reta final (decisão 97): seção "Base de acompanhamento" na aba Praticar. Progressões em `content/progressions/` (graus do campo harmônico, tríades ou tétrades, um acorde por compasso); escolho a progressão, o tom e o andamento (50 a 160 BPM); a base toca em laço, o acorde em cada tempo e a tônica no baixo no primeiro, e o acorde da vez fica destacado. Para com o botão e ao sair da aba.

---

## Épico E5 — Lições e currículo
**US-501 (M, 5)** — Como Guilherme, quero um **currículo em níveis** (iniciante → avançado) com lições em ordem, para seguir um caminho.
- CA: lições carregadas de arquivos de dados; cada lição tem texto curto, visualização e exercícios; indicação de lição concluída; os nomes de notas e acordes no texto seguem a notação escolhida, pelos marcadores da ADR-0008 (US-306).

**US-502 (M, 5)** — Quero o **conteúdo do nível iniciante, do zero**, conforme `docs/12-curriculo-inicial.md`: **módulos 1 a 3** (som e notas, intervalos, escalas; 12 lições), com exemplos para guitarra e violão.
- CA: uma lição por arquivo em `content/lessons/`, no formato da US-501, validada ao carregar; cada lição tem objetivo, texto curto, visualização no braço e ao menos um exercício dos tipos do MVP (`find-note`, `identify-interval`, `identify-scale`); som onde ajuda a entender (por exemplo, ouvir a escala); a mesma lição serve para guitarra e violão, no instrumento escolhido; nomes de notas no texto pelos marcadores da ADR-0008, para seguir a notação escolhida; texto original, sem trecho de material protegido (ADR-0009); um teste carrega todas as lições e confere que visualizações e exercícios valem nos dois instrumentos; o PO revisa o texto no PR e estuda cada lição no celular, e a história só vai para "Feito" sem erro de teoria (decisão 34).

**US-505 (M, 3)** — Quero o **conteúdo do nível iniciante**, **módulos 4 e 5** (acordes e ritmo; 9 lições), com exemplos para guitarra e violão.
- CA: os mesmos da US-502; os exercícios usam também `identify-chord` e o treino com metrônomo (US-603); as lições de acordes abertos mostram as digitações de `content/voicings/` (US-303).

**US-503 (R2, 5)** — Conteúdo intermediário: pentatônicas, modos, campo harmônico, arpejos.
**US-504 (R4, 5)** — Conteúdo avançado: substituições, escalas simétricas, improvisação.
- Feita na reta final (decisão 98): três módulos do nível avançado e quatro lições próprias: tons inteiros, as duas diminutas, substituição de trítono e improvisar com notas-alvo (usando a base da US-404). O núcleo ganha as escalas de tons inteiros, diminuta semitom-tom e diminuta tom-semitom, que também aparecem no Explorar.

---

## Épico E6 — Exercícios de prática
**US-601 (M, 5)** — Como Guilherme, quero **exercícios de "achar a nota"** (ex.: "onde está o Lá na corda 3?"), com correção.
- CA: gera pergunta; usuário toca no braço; feedback imediato; placar da sessão; pergunta e correção seguem a notação escolhida (US-306); cria a aba **Praticar** e o motor de exercícios em `exercises/`; os exercícios da aba vêm de `content/practice/` (decisão 28).

**US-602 (M, 5)** — Quero exercícios de **identificar intervalo/escala/acorde** (múltipla escolha ou no braço).
- CA: três tipos (`identify-interval`, `identify-scale`, `identify-chord`); a pergunta é mostrada no braço (posições destacadas) e pode ser ouvida; resposta por múltipla escolha com 4 opções, sem repetidas, sempre incluindo a correta; o conjunto de opções vem dos parâmetros do exercício (`pool`), escritos em `content/practice/` até as lições existirem (decisão 28); feedback imediato com a explicação (`explain`); nomes exibidos no estilo de notação escolhido; placar da sessão; testes do motor (opções sem duplicatas, a correta sempre presente, `check` correto).

**US-603 (M, 3)** — Quero **treino com metrônomo** (ex.: escala em colcheias com BPM crescente) e registro do BPM máximo.
- CA: o exercício define escala, figura, BPM inicial e incremento; o app toca o metrônomo e mostra a escala no braço; cada rodada tem um compasso de contagem e depois o tempo de subir e descer a escala uma vez, e então o metrônomo para sozinho (decisão 46); como o R1 não detecta notas, o usuário marca "consegui" ou "não consegui" a cada rodada; "consegui" sobe o BPM pelo incremento, "não consegui" encerra; o maior BPM com "consegui" é salvo em `bestBpm` por exercício; o motor do exercício não toca som (quem toca é a `ui/` via `AudioEngine`); testes do motor sem relógio real.
**US-604 (R4, 8)** — Quero exercícios de **ouvido** (identificar intervalo/acorde pelo som).
- Feita na reta final (decisão 95): os tipos `ear-interval` e `ear-chord` usam as perguntas de identificar intervalo e acorde, mas o som toca sozinho a cada pergunta e o braço só aparece depois da resposta; o botão Ouvir repete. Três exercícios em `content/practice/` (intervalos, tríades, acordes com sétima). As respostas contam no progresso com o tipo próprio, separadas das de identificar.

---

## Épico E7 — Tablatura e partitura
**US-701 (R2, 8)** — Como Guilherme, quero **ver como tablatura** a sequência que montei ou abri, sincronizada com o som, para ler o que criei no braço.
- CA: em Explorar > Livre, a sequência do painel aparece também como tablatura (decisão 56); uma linha por corda do instrumento, da mais fina em cima, com o número da casa de cada nota; as notas de um passo ficam na mesma coluna; uma pausa aparece com a sua figura; a figura de cada passo aparece junto da tablatura; ao tocar, o passo que soa fica destacado na tablatura ao mesmo tempo que no braço; mudar, mover ou apagar um passo muda a tablatura na hora; funciona na guitarra e no violão; usável a partir de 360 px, com rolagem para os lados numa sequência longa; usa a biblioteca escolhida no SP-01, atrás de uma camada própria (`ScoreRenderer`, ADR-0005); a partitura fica na US-702.
- Depende do SP-01.
**US-702 (R2, 8)** — Como Guilherme, quero **ver como partitura** (pauta) a mesma sequência da tablatura, para ler as notas também na pauta.
- CA: em Explorar > Livre, a sequência aparece na pauta junto da tablatura, com as mesmas figuras e pausas; clave de sol com a guitarra e o violão escritos uma oitava acima do som, como é o costume; as notas levam a grafia do núcleo (acidentes como no braço); ao tocar, o passo que soa fica destacado na pauta e na tablatura; mudar um passo muda as duas na hora; usável a partir de 360 px; usa a alphaTab atrás do `ScoreRenderer` (ADR-0005). Traz o **Playwright** (decisão 69): um teste num navegador de verdade abre o app, monta uma sequência e confere a tablatura e a pauta desenhadas, e roda no `npm run check` e na CI.
**US-703 (R2, 5)** — Quero **abrir arquivos Guitar Pro e MusicXML** pelo seletor de arquivos, para ver e estudar tabs e partituras.
- CA: arquivo escolhido aparece como tablatura e pauta; erro claro para arquivo inválido; nenhum arquivo é enviado para fora do dispositivo; cria a interface `FileService` em `platform/` com a implementação web (seletor de arquivo).
- Usa a alphaTab, escolhida no SP-01 (ADR-0005). Depende da US-702.

---

## Épico E8 — Técnicas
**US-801 (R2, 5)** — Quero uma **biblioteca de técnicas** (palhetada alternada, legato, bends, slides, vibrato) com descrição, tablatura e exercícios graduais.

**US-802 (R2.1, 3)** — Quero **ouvir cada exercício de técnica** e tocá-lo junto, no andamento que escolher.
- CA: um botão toca o exercício no andamento inicial, com a marcação do passo atual na pauta e na tablatura (como nas sequências da US-310); posso subir o andamento até o alvo; o bend e o slide soam como uma subida de altura, não como duas notas separadas.
- Feita na reta final (decisão 92): um botão Tocar e um controle deslizante de andamento, do inicial ao alvo, em cada exercício; o andamento fica travado enquanto toca. Sem metrônomo junto e sem repetir em laço, nesta primeira versão.

---

## Épico E9 — Progresso e persistência
**US-901 (M, 3)** — Como Guilherme, quero que meu **progresso seja salvo** no dispositivo.
- CA: lições concluídas e pontuações persistem ao fechar o navegador; as configurações (`settings`: notação, instrumento ativo, volume e visual) também; `progress/` grava pelo `KeyValueStore` de `platform/`.

**US-905 (M, 2)** — Como Guilherme, quero uma **sequência de dias** e uma **pontuação**, para manter o hábito de estudo (gamificação básica, decisão do PO).
- CA: um dia conta para a sequência ao concluir **uma lição** ou responder **10 perguntas**, certas ou erradas, somando todos os exercícios do dia; uma rodada do treino com metrônomo vale como uma resposta (decisão 45); pular um dia zera a sequência; o dia segue o fuso local do dispositivo; cada resposta correta, ou rodada com "consegui", soma 10 pontos a um total; sequência e pontuação aparecem na tela inicial e ficam salvas no progresso (`streak`, `score`); testes com relógio simulado (virada de dia, dia pulado).

**US-902 (R2, 3)** — Quero ver **estatísticas detalhadas** (taxa de acerto por tipo de exercício, histórico por dia, evolução do BPM).

**US-904 (ideia, futuro)** — Gamificação além do básico: conquistas, metas semanais e desafios.
**US-903 (R5, 5)** — Exportar/importar progresso (arquivo) para trocar de dispositivo. *(a parte de formato web↔desktop foi antecipada em US-1103)*
- Fechada sem código na reta final: a US-1103 já exporta e importa o progresso em arquivo, na web e no desktop, o que cobre a troca de dispositivo.

---

## Épico E10 — Plataforma e qualidade
**US-1001 (M, 3)** — Quero **instalar como PWA** e usar offline.
- CA: manifest com nome (vindo da configuração central do nome), ícones e `start_url`/`scope` corretos no subcaminho do GitHub Pages (ADR-0010); service worker guarda o app e o `content/`; depois do primeiro acesso, abre e funciona em modo avião, com áudio; instalável no Chrome/Edge e adicionável à tela inicial no Safari (iOS); ao publicar versão nova, o app a baixa por trás e passa a usá-la na abertura seguinte, sem precisar limpar o cache e sem recarregar sozinho (decisão 50).

**US-1003 (R2, 1)** — Como Guilherme, quero **ver a versão do app** na tela, para saber no celular se a versão nova já chegou antes de testar.
- CA: um identificador discreto da versão aparece no rodapé; ele muda a cada publicação na `main` e vem do build, sem ser escrito à mão; o pedido de teste no celular cita o identificador a procurar (retrospectiva do Sprint 9, decisão 68).

**US-1002 (M, 3)** — Quero **deploy automático** (CI) a cada merge na branch principal, com testes rodando.
- CA: workflow do GitHub Actions; a cada PR: instalar, checar tipos, lint e testes com cobertura (falha se `src/core/` ficar abaixo de 90%); a cada merge na `main`: build e deploy no **GitHub Pages** (ADR-0010) com o `base` do subcaminho; a `main` é protegida e só recebe PR com CI verde; o site publicado abre sem erro no console.

---

## Épico E11 — Plataforma desktop
**US-1101 (M, 3)** — Como desenvolvedor, quero uma **camada `platform/`** com `PlatformServices`, `KeyValueStore` e `Capabilities`, com implementação web e em memória, para isolar o que depende da plataforma.
- CA: nenhuma chamada direta a `localStorage` ou APIs de shell fora de `platform/`; testes com `createInMemoryPlatform()`; teste de arquitetura (dependency-cruiser) no CI. O uso do `KeyValueStore` por `progress/` fica na US-901. `FileService` e `MidiService` **não** entram no R1: `FileService` chega com a US-703 (R2, seletor de arquivo da web) e ganha a versão desktop na US-1104; `MidiService` chegou com a US-1105 (R5). Até lá, `capabilities` informa `nativeFileDialogs: false` e `midi: false`.

**US-1102 (R3, 8)** — Como Guilherme, quero **instalar o app no desktop** (macOS e Windows), para estudar sem abrir o navegador.
- CA: o app abre numa janela própria com a mesma interface; funciona offline; instaladores para **macOS e Windows** gerados pelo CI (matriz de sistemas); atualizações de conteúdo vêm junto com a versão.
- Instaladores **sem assinatura digital** (decisão 81): a primeira abertura mostra o aviso do sistema, e o README explica como abrir. O Windows é conferido por um teste de fumaça no CI (o app abre e mostra a tela inicial); o teste à mão é só no macOS (decisão 82).

**US-1103 (R3, 3)** — Quero que o **progresso seja o mesmo formato** na web e no desktop (exportar/importar), para migrar entre eles.
- CA: arquivo JSON versionado exportado de um e importado no outro sem perda. Seção "Seu progresso" acima do rodapé; importar substitui o progresso depois de comparar os dois e confirmar; arquivos que não são progresso, danificados ou de versão mais nova são recusados sem mudar nada (decisão 89).

**US-1104 (R3, 5)** — Como Guilherme, quero **abrir arquivos de tablatura/partitura do meu computador** no app desktop.
- CA: diálogo "Abrir arquivo" via implementação desktop do `FileService` (a interface nasce na US-703); os formatos são os da US-703 (Guitar Pro e MusicXML); na web, continua o seletor de arquivo.
- Escolha do PO (decisão 90): uma ponte própria só com abrir e salvar, mesmo com o Electron já mostrando a janela do sistema para o seletor da web. O diálogo tem título, o filtro diz o que abre e o app lembra a última pasta; salvar o progresso (US-1103) usa o mesmo caminho.

**US-1105 (R5, 5)** — Quero **conectar um teclado MIDI** (principalmente no desktop) para tocar e responder exercícios.
- CA: cria a interface `MidiService` em `platform/` e suas implementações; lista dispositivos; notas recebidas acionam o exercício; na web, mostrar aviso se o navegador não suportar.
- Movida do R3 para o R5, junto do piano (US-204), pela decisão 83.
- Feita na reta final (decisão 100): `MidiService` em `platform/` (Web MIDI na web e no desktop; versão de memória nos testes). No exercício de achar a nota, "Usar teclado MIDI" liga o teclado: a tecla soa e responde, em qualquer oitava; mostra os teclados conectados ou avisa que não há nenhum; sem MIDI no navegador (Safari, Firefox), avisa.

---

## Itens técnicos (spikes)
- **SP-01 (R2, 3):** protótipo comparando alphaTab, VexFlow e OSMD para tab/partitura, com prazo fixo de 3 pontos.
  - CA: o protótipo fica numa branch descartável, sem mesclar (decisão 57); as três candidatas desenham a mesma sequência de exemplo, própria, como tablatura e como pauta; a comparação cobre os 7 critérios do ADR-0005, mais o tamanho que cada uma soma ao app (comprimido) e o tempo para desenhar no iPhone; os arquivos Guitar Pro e MusicXML do teste são criados pelo time (ADR-0009); o resultado fecha o ADR-0005 com a escolha e as consequências.
- **SP-02:** medir latência de áudio em celular e desktop com Web Audio.
- **SP-03:** avaliar detecção de altura (YIN/autocorrelação) para o afinador (US-405), antes dele, no R2.
- **SP-04 (R3, 3):** protótipo de empacotamento desktop comparando Electron e Tauri (suporte a Web Audio e Web MIDI, latência, tamanho, assinatura/instalador, esforço de manutenção). Define o ADR-0007. Prazo fixo de 3 pontos; o protótipo fica numa branch descartável, como no SP-01 (decisão 57), e só o ADR e o relatório são mesclados.
