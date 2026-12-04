# 03 — Backlog do Produto

Formato: **ID — Como [persona], quero [ação], para [benefício].** + critérios de aceite (CA).
Prioridade: **M** = MVP (Release 1), **R2 a R5** = releases posteriores (R2 leitura de tab/partitura e intermediário; R3 desktop; R4 baixo, ouvido, afinador e avançado; R5 piano). Estimativa em pontos (tamanho relativo: 1, 2, 3, 5, 8).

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

**US-105 (R2, 5)** — Como desenvolvedor, quero **modos** (jônio a lócrio) e **campo harmônico**.
- CA: dado tom, devolve os 7 graus com acordes e funções.

---

## Épico E2 — Modelo de instrumentos
**US-201 (M, 5)** — Como desenvolvedor, quero um **modelo de instrumento como dados** (cordas, afinação, nº de trastes), para suportar vários instrumentos.
- CA: guitarra 6 cordas afinação padrão definida em dados; dada (corda, traste) devolve a nota e vice-versa; adicionar afinação nova não exige mudar código; testes.

**US-202 (R4, 3)** — Quero afinações alternativas (Drop D, DADGAD, meio tom abaixo).
**US-203 (M, 2)** — Como Guilherme, quero o **violão** (aço e nylon) como instrumento, para estudar no meu violão também.
- CA: definido só por dados (mesmo modelo da guitarra, com as particularidades do instrumento); selecionável na interface; braço, escalas, acordes e áudio funcionam com ele; testes de mapeamento posição ↔ nota.

**US-205 (R4, 3)** — Quero o **baixo** (4 e 5 cordas) como instrumento.
**US-204 (R5, 8)** — Quero piano/teclado como instrumento, com modelo de teclas.

---

## Épico E3 — Braço interativo
**US-301 (M, 5)** — Como Guilherme, quero ver o **braço da guitarra** na tela com todas as notas, para me localizar.
- CA: mostra 6 cordas e 12+ trastes; rótulos de notas liga/desliga (nome, grau ou nada); destaca marcações (3, 5, 7, 9, 12); funciona em tela de celular (rolável) e desktop.

**US-302 (M, 3)** — Quero **destacar uma escala** no braço escolhendo tônica e tipo, para ver os padrões.
- CA: tônica destacada; demais notas da escala em outra cor; muda ao trocar tônica/escala.

**US-303 (M, 3)** — Quero **ver um acorde** no braço (digitação) escolhendo tipo e raiz.
- CA: mostra ao menos uma digitação por acorde; indica cordas mudas.

**US-304 (R2, 5)** — Quero ver **posições/caixas** (CAGED e 5 caixas pentatônicas).

**US-306 (M, 3)** — Como Guilherme, quero **alternar a notação entre letras e solfejo** (C ou Dó), para ver as notas como eu preferir.
- CA: opção na interface, salva nas configurações; vale para braço, lições, exercícios e nomes de acordes; padrão em letras; testes em `core/notation` (ADR-0008).

---

## Épico E4 — Áudio
**US-401 (M, 5)** — Como Guilherme, quero **ouvir** notas, escalas e acordes, para associar som e teoria.
- CA: clicar numa nota do braço toca a nota correta; botão toca a escala subindo e descendo; botão toca o acorde; volume ajustável.

**US-402 (M, 3)** — Quero um **metrônomo** com BPM ajustável e compasso.
- CA: 30–240 BPM; acento no tempo 1; sem atraso audível perceptível.

**US-403 (R4, 8)** — Quero **afinador** e detecção de nota pelo microfone.
**US-404 (R4, 5)** — Quero **base de acompanhamento** (progressões) para tocar junto.

---

## Épico E5 — Lições e currículo
**US-501 (M, 5)** — Como Guilherme, quero um **currículo em níveis** (iniciante → avançado) com lições em ordem, para seguir um caminho.
- CA: lições carregadas de arquivos de dados; cada lição tem texto curto, visualização e exercícios; indicação de lição concluída.

**US-502 (M, 8)** — Quero o **conteúdo do nível iniciante, do zero**, conforme `docs/12-curriculo-inicial.md` (módulos 1 a 5), com exemplos para guitarra e violão.

**US-503 (R2, 5)** — Conteúdo intermediário: pentatônicas, modos, campo harmônico, arpejos.
**US-504 (R4, 5)** — Conteúdo avançado: substituições, escalas simétricas, improvisação.

---

## Épico E6 — Exercícios de prática
**US-601 (M, 5)** — Como Guilherme, quero **exercícios de "achar a nota"** (ex.: "onde está o Lá na corda 3?"), com correção.
- CA: gera pergunta; usuário toca no braço; feedback imediato; placar da sessão.

**US-602 (M, 5)** — Quero exercícios de **identificar intervalo/escala/acorde** (múltipla escolha ou no braço).
**US-603 (M, 3)** — Quero **treino com metrônomo** (ex.: escala em colcheias com BPM crescente) e registro do BPM máximo.
**US-604 (R4, 8)** — Quero exercícios de **ouvido** (identificar intervalo/acorde pelo som).

---

## Épico E7 — Tablatura e partitura
**US-701 (R2, 8)** — Quero **ver tablatura** de um exercício sincronizada com o áudio.
**US-702 (R2, 8)** — Quero **ver partitura** (pauta) do mesmo exercício.
**US-703 (R2, 5)** — Quero **abrir arquivos Guitar Pro e MusicXML** pelo seletor de arquivos, para ver e estudar tabs e partituras.
- CA: arquivo escolhido aparece como tablatura e pauta; erro claro para arquivo inválido; nenhum arquivo é enviado para fora do dispositivo.
- Nota: antes de implementar, fazer um **spike** (ADR-0005) para escolher a biblioteca.

---

## Épico E8 — Técnicas
**US-801 (R2, 5)** — Quero uma **biblioteca de técnicas** (palhetada alternada, legato, bends, slides, vibrato) com descrição, tablatura e exercícios graduais.

---

## Épico E9 — Progresso e persistência
**US-901 (M, 3)** — Como Guilherme, quero que meu **progresso seja salvo** no dispositivo.
- CA: lições concluídas e pontuações persistem ao fechar o navegador.

**US-902 (R2, 3)** — Quero ver **estatísticas** e sequência de dias (gamificação básica).

**US-904 (ideia, futuro)** — Gamificação além do básico: conquistas, metas semanais e desafios.
**US-903 (R5, 5)** — Exportar/importar progresso (arquivo) para trocar de dispositivo. *(a parte de formato web↔desktop foi antecipada em US-1103)*

---

## Épico E10 — Plataforma e qualidade
**US-1001 (M, 3)** — Quero **instalar como PWA** e usar offline.
**US-1002 (M, 3)** — Quero **deploy automático** (CI) a cada merge na branch principal, com testes rodando.

---

## Épico E11 — Plataforma desktop
**US-1101 (M, 5)** — Como desenvolvedor, quero uma **camada `platform/`** com interfaces (`KeyValueStore`, `FileService`, `MidiService`, `Capabilities`) e implementação web, para isolar o que depende da plataforma.
- CA: nenhuma chamada direta a `localStorage` ou APIs de shell fora de `platform/`; `progress/` usa `KeyValueStore`; testes com implementação em memória.

**US-1102 (R3, 8)** — Como Guilherme, quero **instalar o app no desktop** (macOS e Windows), para estudar sem abrir o navegador.
- CA: o app abre numa janela própria com a mesma interface; funciona offline; instaladores para **macOS e Windows** gerados pelo CI (matriz de sistemas); atualizações de conteúdo vêm junto com a versão.

**US-1103 (R3, 3)** — Quero que o **progresso seja o mesmo formato** na web e no desktop (exportar/importar), para migrar entre eles.
- CA: arquivo JSON versionado exportado de um e importado no outro sem perda.

**US-1104 (R3, 5)** — Como Guilherme, quero **abrir arquivos de tablatura/partitura do meu computador** no app desktop.
- CA: diálogo "Abrir arquivo" via `FileService`; formatos suportados definidos após SP-01; na web, usar seletor de arquivo como alternativa.

**US-1105 (R3, 5)** — Quero **conectar um teclado MIDI** (principalmente no desktop) para tocar e responder exercícios.
- CA: lista dispositivos via `MidiService`; notas recebidas acionam o exercício; na web, mostrar aviso se o navegador não suportar.

---

## Itens técnicos (spikes)
- **SP-01:** protótipo comparando alphaTab, VexFlow e OSMD para tab/partitura (tempo: 1 sprint curto).
- **SP-02:** medir latência de áudio em celular e desktop com Web Audio.
- **SP-03:** avaliar detecção de altura (YIN/autocorrelação) para afinador.
- **SP-04:** protótipo de empacotamento desktop comparando Electron e Tauri (suporte a Web Audio e Web MIDI, latência, tamanho, assinatura/instalador, esforço de manutenção). Define o ADR-0007.
