# 11 — Decisões de Produto

Registro das respostas do PO (Guilherme) à lista de dúvidas, em 04/12/2026. Cada decisão aponta os documentos afetados.

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 1 | Notação das notas | **Letras e solfejo**, com troca na interface. O código usa sempre letras. | ADR-0008, glossário, US-306, `core/notation` |
| 2 | Escopo do MVP | **Guitarra elétrica e violão** (iniciante). Baixo e piano depois. | Visão, backlog (US-203), roadmap |
| 3 | Currículo | Nível iniciante **do zero**. | `12-curriculo-inicial.md`, US-502 |
| 4 | Exercícios do MVP | Manter os três tipos (achar a nota, identificar, treino com metrônomo). Ouvido fica para o R4. | Backlog |
| 5 | Som | Timbre **simples/sintetizado** no MVP. | ADR-0006 (sem mudança) |
| 6 | Gamificação | **O básico** (sequência de dias, pontuação). Mais, talvez, no futuro. | US-902, US-904 (ideia) |
| 7 | Partitura | **Antecipar** a leitura de tab e partitura para antes do desktop. | Roadmap (R2 = leitura), US-701/702/703 |
| 8 | Uso | **Pessoal** (sem monetização, sem contas). | Visão, ADR-0009 |
| 9 | Repositório | **Público**. | ADR-0009, convenções, RNF-17 |
| 10 | Desktop | **macOS e Windows**. | ADR-0007, US-1102, plano de testes |
| 11 | Celular | **PWA atende**. | ADR-0001 (sem mudança) |
| 12 | Ordem dos instrumentos | Indiferente: baixo antes do piano. | Roadmap |
| 13 | Stack | Manter TypeScript + React. | ADR-0002 (sem mudança) |
| 14 | Formatos de tab/partitura | **Guitar Pro e MusicXML**. | ADR-0005, US-703 |
| 15 | Numeração das cordas | 1 = mais fina (padrão do documento). | Glossário |
| 16 | Pauta | Escrita **uma oitava acima** do som real; o núcleo guarda a altura real. | Glossário, ADR-0005 |
| 17 | Grafia dos acidentes | Sustenido ou bemol **conforme a tonalidade**. | Glossário, testes |
| 18 | Acompanhamento | **GitHub Projects**. | Convenções, roadmap |
| 19 | Nome | **Em aberto** (provisório: Semínima). | — |

### Revisão de 04/12/2026 (após a leitura crítica dos documentos)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 20 | Hospedagem | **GitHub Pages**. | ADR-0010, US-1002, US-1001, arquitetura |
| 21 | Licença | **MIT para o código**; licença do conteúdo das lições continua em aberto. | ADR-0009, convenções, README |
| 22 | Escopo extra do R1 | Entram no R1: **ritmo básico** (US-106), **acordes e graus de uma tonalidade maior, I–IV–V** (US-107) e **primeira caixa da pentatônica** (US-305). Campo harmônico completo (US-105) e as 5 caixas (US-304) ficam no R2. | Backlog, roadmap, arquitetura, currículo |
| 23 | Digitação dos acordes | **Dados curados** em `content/voicings/`, validados por teste. | US-303, arquitetura §4.4, glossário |
| 24 | Cifras em solfejo | Só a **raiz** muda; o **sufixo** fica igual. Acorde maior com sétima maior exibido como **7M**. | ADR-0008, glossário, US-306, testes |
| 25 | Gamificação no R1 | **Sequência de dias e pontuação** entram no R1 (US-905); estatísticas detalhadas ficam no R2 (US-902). | Backlog, roadmap, modelo de progresso |
| 26 | Capacidade dos sprints | **12 a 16 pontos**; recalibrar após o Sprint 1. | Roadmap |

### Design (07/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 27 | Visual | **Compasso** (grid modular) como padrão e **Madeira** (orgânico) como alternativa, trocados por uma **chave**, no lugar do modo claro/escuro. Escolhidos entre quatro direções; ficaram de fora Concreto (brutalismo) e Bossa (papel recortado). | US-307, arquitetura §3.6, convenções |
| 28 | Entrada dos exercícios | Antes das lições (S6), os exercícios ficam numa aba **Praticar**, ao lado de **Explorar** (o braço). Cada exercício da aba vem de um arquivo em `content/practice/`, no mesmo formato `{ type, params }` das lições; no S6 as lições passam a usar os mesmos tipos. Decidido no planejamento do Sprint 5, em 09/12/2026. | US-601, US-602, arquitetura §3.6 e §4.5 |
| 29 | Acordes do iniciante | Digitações para os abertos maiores **C, A, G, E, D** e **F** (com pestana), os menores **Am, Em, Dm** e as sétimas **A7, B7, C7, D7, E7, G7**. Cobre as lições 4.1 a 4.6 e o I–IV–V em C, G, D, A e E. | US-303, currículo (módulo 4) |
| 30 | Acorde no braço | O Explorar ganha a escolha **Mostrar: Escala ou Acorde**. No modo Acorde, raiz e tipo são livres; sem digitação curada, a tela avisa em vez de mostrar uma forma gerada. | US-303, arquitetura §3.6 |

### Planejamento do Sprint 6 (10/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 31 | Capacidade dos sprints | **Mantida em 12 a 16 pontos**, mesmo com os Sprints 4 e 5 entregues em cerca de um dia cada: o conteúdo das lições pesa mais na revisão que no código. | Roadmap |
| 32 | Revisão dos PRs | O ritmo de mesclagem continua; cada PR de história traz uma seção **"Para ler com calma"** com os 2 ou 3 trechos de código que mais valem a leitura. | Convenções |
| 33 | Som no modo silencioso do iPhone | **Fica como está**: o som segue a chave do aparelho. O roteiro de teste no celular avisa para tirar do silencioso. | — |
| 34 | Autoria das lições | O time escreve as lições; o PO revisa o texto no PR e estuda cada lição no celular antes de "Feito". Pronto = sem erro de teoria. | US-502, US-505, plano de testes |
| 35 | Tamanho do conteúdo iniciante | A US-502 foi **dividida**: módulos 1 a 3 no S6 (US-502, 5 pontos) e módulos 4 e 5 no S7 (US-505, 3 pontos), depois do treino com metrônomo (US-603), que o módulo 5 usa. O total do R1 não muda. | Backlog, roadmap, currículo |

### Lições (10/12/2026, US-501)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 36 | Lição concluída | Conta quando o usuário toca **Concluir lição**, no fim dela. Salvar entre visitas é da US-901. | US-501, arquitetura §3.6 |
| 37 | Pré-requisitos | **Só sugerem**: toda lição abre, e a lição avisa quais sugeridas antes ainda não foram concluídas. | US-501, arquitetura §3.6 |
| 38 | Texto das lições | Um **subconjunto de Markdown** lido pelo próprio app (parágrafos, subtítulos, listas, negrito, itálico e marcadores de nota e acorde), sem dependência nova e sem HTML. | Arquitetura §3.3 |

### Ideias do PO depois do Sprint 6 (12/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 39 | Notas livres no braço | O Explorar ganha um modo em que o usuário marca **uma, duas ou mais notas livremente, sem exercício**, e ouve juntas ou uma por uma. Entra no **Sprint 7**. | US-309, roadmap |
| 40 | Sequências do usuário | O usuário monta, toca e salva sequências de passos com uma ou mais notas cada (power chords, riffs, frases). Entra no **Sprint 8**. | US-310, roadmap |
| 41 | Sprint 8 (R1.1) | Um sprint a mais, antes do R2, com as sequências e o metrônomo clássico. O **marco do MVP continua no fim do S7**; a tablatura e a partitura começam um sprint mais tarde. | Roadmap |
| 42 | Metrônomo clássico | O visual **Madeira** ganha um metrônomo de pêndulo, com desenho original; o Compasso mantém o painel atual. | US-308 |
| 43 | Afinador | Uma versão simples **sobe do R4 para o R2** (US-405, 5 pontos). Reconhecer a nota tocada nos exercícios continua no R4 (US-403, agora com 3 pontos). | Backlog, roadmap |

### Planejamento do Sprint 7 (12/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 44 | Ordem do Sprint 7 | **Instalar como app vem primeiro** (US-1001), depois notas livres, treino com metrônomo, lições dos módulos 4 e 5 e, por último, sequência e pontuação. | Roadmap |
| 45 | Quando o dia conta | **Uma lição concluída ou 10 respostas**, certas ou erradas. Uma rodada do treino com metrônomo vale como uma resposta. | US-905, glossário, arquitetura §4.3 |
| 46 | Rodada do treino | O app **para sozinho**: um compasso de contagem e a escala uma vez, subindo e descendo. Depois o usuário marca "consegui" ou "não consegui". | US-603 |
| 47 | Braço no modo livre | Os **nomes de todas as notas aparecem apagados**, e as marcadas ganham destaque. | US-309 |

### Instalação como app (12/12/2026, US-1001)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 48 | Modo offline | **Biblioteca pronta** (`vite-plugin-pwa`), em vez de um service worker escrito no projeto. | ADR-0011 |
| 49 | Ícone do app | Semínima escura sobre o **laranja do Compasso**, o visual padrão. | US-1001, `public/icons/` |
| 50 | Versão nova | Entra **na abertura seguinte**: sem aviso e sem recarregar no meio do estudo. | US-1001, ADR-0011 |

### Planejamento do Sprint 8 (13/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 51 | Duração dos passos | **Cada passo escolhe a sua figura** (semibreve a semicolcheia) sobre o andamento. Usa o ritmo do núcleo (US-106) e já serve para a tablatura do R2. | US-310 |
| 52 | Pausa | **Um passo sem notas é uma pausa**, com a sua própria figura, como a música escreve. | US-310 |
| 53 | Tamanho da US-310 | **Dividida em duas**: montar e tocar (US-310, 5 pontos) e salvar com nome (US-311, 3 pontos), com um teste no celular entre elas. | Backlog, roadmap |
| 54 | Ajustes do Madeira | Os dois detalhes de layout (issue #68, 1 ponto) **entram no S8**, primeiro, antes da US-308, que mexe no mesmo visual. | Roadmap |

### Planejamento do Sprint 9 (13/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 55 | Meta do S9 | **Leitura primeiro**: SP-01 (3 pontos, com prazo fixo) → US-701 (8) → US-105 (5), 16 pontos. A tablatura aparece já no primeiro sprint do R2. | Roadmap, backlog |
| 56 | Primeira tablatura | A US-701 mostra **as sequências do usuário** (US-310 e US-311), que já guardam corda, casa e figura. Exercícios e lições em tablatura ficam para depois. | US-701 |
| 57 | Código do SP-01 | O protótipo fica numa **branch descartável**, sem mesclar. O que entra na `main` é o ADR-0005 com a comparação; o app não ganha dependência no spike. | SP-01, ADR-0005 |
| 58 | Abrir sequência com passos não salvos | Vira um **cartão no backlog**, sem sprint: a US-312 (1 ponto) pergunta antes de descartar os passos do painel. Até lá, abrir substitui sem perguntar. | US-312 |
| 59 | Biblioteca de tablatura e partitura | **alphaTab**, depois do SP-01: a única que abre Guitar Pro e a de desenho mais legível no iPhone. | ADR-0005 |

### Durante a US-701 (14/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 60 | Lugar da tablatura | **Abaixo dos passos**, sempre à vista quando há passos, antes do andamento e do botão de tocar. | US-701 |
| 61 | Sequência longa | **Uma linha que rola para os lados** e acompanha o passo que soa, como no critério de aceite. | US-701 |
| 62 | Último compasso | **Completado com pausas**, como a música escreve. | US-701, `sequenceBars` |

### Durante a US-105 (14/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 63 | Campo harmônico menor | **Graus da menor natural**, mais o **V e o vii° da menor harmônica**, como a maioria dos métodos ensina (Lá menor: Am, Bdim, C, Dm, Em, F, G, e ainda E7 e G♯dim7). | US-105, `harmonicField` |
| 64 | Funções dos graus | **Como Chediak.** Maior: tônica I, iii, vi; subdominante ii, IV; dominante V, vii°. Menor: tônica i, III; subdominante ii°, iv, VI; dominante v, VII, V e vii°. | US-105 |
| 65 | Numerais das tétrades | **Estilo popular:** IMaj7, IIm7, V7, VIIm7(♭5); no menor, ♭IIIMaj7, ♭VII7 (o "Maj7" virou "7M" na decisão 70). As tríades seguem no estilo clássico (ii, vii°). | US-105, glossário |
| 66 | Acorde dim7 no Explorar | **Fica na lista de acordes** como os outros tipos. Sem digitação curada ainda, o braço mostra o aviso, como no m7(♭5); a digitação pode vir depois em `content/voicings/`. | US-105 |

### Planejamento do Sprint 10 (14/12/2026)

| # | Tema | Decisão | Onde se reflete |
|---|---|---|---|
| 67 | Meta do S10 | **Fechar a leitura:** #86 (sem pontos) → #84 (1) → US-1003 (1) → US-312 (1) → US-702 (8) → US-703 (5), 16 pontos. O épico E7 termina. | Roadmap, backlog |
| 68 | Versão na tela | Vira a **US-1003** (1 ponto), no S10: o rodapé mostra a versão, e o pedido de teste no celular diz qual procurar. | US-1003, retrospectiva do Sprint 9 |
| 69 | Playwright | Entra **com a US-702**: um teste num navegador de verdade confere a tablatura e a pauta desenhadas, no `npm run check` e na CI. | US-702, plano de testes |
| 70 | Numerais das tétrades | **Com ♭ e com 7M**, igual à cifra do app: I7M, IIm7, V7, ♭III7M, ♭VII7. Substitui o "Maj7" da decisão 65. Ajuste no cartão #86. | US-105, glossário |
| 71 | Identificador da versão | O rodapé mostra o **commit curto** do build na mesma linha do texto atual: "Em construção. · versão 9586a08". Vem do build (o commit mesclado na `main`), nunca escrito à mão; o pedido de teste no celular cita esse código. | US-1003 |
| 72 | Aviso de passos não salvos | Decidido pelo time na reta final do R2 (o PO delegou em 14/12): a pergunta aparece **na linha da sequência**, como a de apagar: "Os passos do painel não estão salvos. Descartar e abrir {nome}?", com **Descartar e abrir** e **Cancelar**. "Não salvos" quer dizer diferente de todas as sequências salvas, sem contar a ordem em que as notas de um passo foram marcadas. | US-312 |
| 73 | Pauta junto da tablatura | Decidido pelo time (delegado em 14/12): a pauta fica **em cima da tablatura, na mesma imagem**, e o título vira **"Pauta e tablatura"**. Não há opção para esconder uma das duas por enquanto. | US-702 |
| 74 | Abrir partitura | Decidido pelo time (delegado em 14/12): uma área nova, **Ler**, ao lado de Lições, com **Abrir arquivo**. A partitura aparece com pauta e tablatura, em páginas que quebram na largura da tela, uma faixa por vez, com um seletor **Faixa** quando há mais de uma. Um arquivo sem casas (como a maioria dos MusicXML) ganha a tablatura calculada no instrumento escolhido, o mais perto possível da pestana. | US-703 |
| 75 | 5 caixas e CAGED | Decidido pelo time (delegado em 14/12): em **Região**, Braço todo e **Caixa 1 a 5**, numeradas a partir da tônica menor, com duas notas por corda. No modo Acorde, para acordes **maiores**, **Forma (CAGED)**: Digitação, ou as formas C, A, G, E e D na ordem em que aparecem subindo o braço. Cada forma é a digitação aberta da letra levada até a tônica. As formas menores ficam para depois, porque faltam as digitações abertas de Cm e Gm. As letras das formas não mudam com o solfejo: CAGED é um nome próprio. | US-304 |
| 76 | Estatísticas | Decidido pelo time (delegado em 14/12): **Seus números** fica no fim da aba Praticar, com três partes. **Acerto por tipo de exercício** é uma tabela com respostas e porcentagem. **Últimos 14 dias** mostra só os dias com respostas. **Evolução do BPM** lista cada recorde de um treino com o dia, como "60 BPM em 01/12 → 72 BPM em 14/12". O progresso guarda 90 dias de respostas. Os recordes de antes desta versão não têm dia e não aparecem na evolução. | US-902 |
| 77 | Biblioteca de técnicas | Decidido pelo time (delegado em 14/12): **Técnicas** fica na aba Praticar, entre os exercícios e Seus números. São cinco técnicas (palhetada alternada, legato, slides, bends e vibrato), cada uma com texto e 3 níveis, todo o material original. Cada nível mostra pauta e tablatura com as marcas da técnica e o andamento para começar e para chegar. Ouvir os exercícios fica para depois. | US-801 |
| 78 | Conteúdo intermediário | Decidido pelo time (delegado em 14/12): o nível intermediário tem 4 módulos e 8 lições: (1) Pentatônica pelo braço, com as 5 caixas e a ligação entre elas; (2) Modos, com a introdução e o dórico, e o mixolídio e o lídio; (3) Campo harmônico, maior e menor, com o V emprestado; (4) Arpejos, de tríade e com sétima. As lições ganham duas visualizações novas, **modo** e **arpejo**, e a caixa da pentatônica pode ser de 1 a 5. Todo o material é original. | US-503 |
| 79 | Onde fica o afinador | Decidido pelo time (delegado em 14/12): o **Afinador** fica embaixo do metrônomo, visível em todas as abas, com um botão Ligar/Desligar. O microfone só abre ao ligar e fecha ao desligar ou ao sair do app. Mostra a nota ouvida, a corda solta mais próxima do instrumento escolhido, um ponteiro de -50 a +50 cents e "Baixa", "Afinada" (até 5 cents) ou "Alta". Afinação de referência fixa em A4 = 440 Hz. | US-405 |
| 80 | Pendências do R2 | O CAGED nas formas menores e o som dos exercícios de técnica viram as histórias **US-313** e **US-802** (R2.1, 3 pontos cada), no backlog. Entram num sprint quando houver folga. | Backlog, roadmap |
| 81 | Assinatura dos instaladores | **Sem assinatura digital** no R3: o app é para uso pessoal, e o aviso do sistema aparece só na primeira abertura. A conta da Apple e o certificado do Windows ficam para quando o app for distribuído para outras pessoas. | US-1102 |
| 82 | Teste do Windows | O PO testa à mão só no macOS. O Windows é conferido por um **teste de fumaça no CI**: o instalador é gerado, o app abre e mostra a tela inicial. | US-1102 |
| 83 | MIDI | A **US-1105** (teclado MIDI) sai do R3 e vai para o **R5**, junto do piano (US-204), onde o teclado faz sentido. O R3 fica com 19 pontos. | Backlog, roadmap |
| 84 | Meta do S13 | **Desktop instalado:** SP-04 (3, prazo fixo) → US-1102 (8) → US-1103 (3), 14 pontos. O spike escolhe o shell e fecha o ADR-0007 antes da US-1102. A US-1103 vem logo depois, porque o app desktop guarda o progresso separado do navegador, como o iPhone (ADR-0011). O nome do app segue provisório: ele está centralizado em `src/config/app.ts`, e trocar depois é uma mudança pequena. | Roadmap |
| 85 | Shell desktop | **Electron**, escolhido pelo PO em 15/12/2026 depois do SP-04: o mesmo Chromium dos testes, Web MIDI para o R5 e nada de Rust. O tamanho (~116 MB) não pesa para uso pessoal. | ADR-0007, US-1102 |
| 86 | Afinador sem microfone | O afinador ganha **notas de referência**: um botão por corda solta do instrumento escolhido toca a nota em som contínuo, para afinar de ouvido. Funciona sem microfone (o computador do PO não tem). A escolha da entrada de áudio e o guia da 5ª casa ficaram de fora. | US-406 |
| 87 | Afinador em aba própria | Escolha do PO em 15/12/2026, depois de testar no iPhone: era preciso rolar a tela para ver o ponteiro. O afinador vira a **aba Afinador**, a quinta, e sai de baixo do metrônomo. No alto ficam a nota, a corda e o ponteiro, com o botão Ligar logo abaixo. Embaixo ficam as **notas de referência** da US-406, da corda mais grossa para a mais fina. A 360 px, as abas ocupam duas linhas. | US-407, US-406 |
| 88 | Onde baixar e como atualizar o app desktop | Escolha do PO em 15/12/2026 (US-1102). A cada mesclagem na `main`, o CI troca os instaladores da página de Releases **desktop** do GitHub, com endereço fixo e nomes de arquivo fixos (`Seminima-mac-arm64.dmg`, `Seminima-mac-x64.dmg`, `Seminima-windows-x64.exe`). Para atualizar, baixa-se e instala-se de novo; o progresso fica guardado. Sem atualização automática nem aviso de versão nova: sem assinatura, a atualização automática não funciona no Mac. Os nomes de arquivo não têm acento: o Electron não abre a partir de um caminho com "í"; o nome que aparece no Mac e no menu Iniciar continua Semínima. | US-1102 |
| 89 | Exportar e importar o progresso | Escolhas do PO em 16/12/2026 (US-1103). A seção **Seu progresso** fica no fim da página, acima da versão, com os botões Exportar e Importar. Importar **substitui** o progresso deste app pelo do arquivo, inclusive tema e notação, depois de mostrar lições concluídas, pontos e respostas dos dois e pedir confirmação. Não junta os dois: importar duas vezes o mesmo arquivo contaria tudo em dobro. O arquivo se chama `seminima-progresso-AAAA-MM-DD.json` e é o mesmo na web e no desktop. | US-1103 |
| 90 | Arquivos no app desktop | Escolha do PO em 16/12/2026 (US-1104). O Electron já mostrava a janela do sistema para o seletor da web, mas o desktop ganha uma **ponte própria**, só com abrir e salvar: o diálogo Abrir tem título ("Abrir tablatura ou partitura"), o filtro diz o que abre ("Guitar Pro e MusicXML") e o app **lembra a última pasta usada**, entre uma abertura e outra. Exportar o progresso (US-1103) usa o diálogo Salvar pelo mesmo caminho. Na web nada muda. | US-1104, ADR-0007, arquitetura §3.5.0 |
| 91 | Reta final do projeto | Pedido do PO em 16/12/2026, depois da US-1104: o time faz o R2.1, o R4 e o R5 sem esperar o PO a cada história, como na reta final do R2, e para quando o uso semanal do Claude chegar a 60%. As escolhas de produto seguem a opção recomendada e ficam registradas aqui; o PO testa depois. Na US-313, as digitações abertas são Cm `x31013` e Gm `310033`, as mais comuns. | Roadmap, US-313 |
| 92 | Ouvir os exercícios de técnica | Escolha do time na reta final (decisão 91), na opção mais simples: cada exercício tem um botão **Tocar** e um controle deslizante de andamento, do inicial ao alvo, que fica travado enquanto toca. A nota que soa é marcada na pauta e na tablatura. O bend sobe um tom sem tocar a nota de novo; o slide desliza da nota anterior até a nova, como um som só. Metrônomo junto e repetição em laço ficaram de fora, mas são fáceis de somar depois. | US-802 |
| 93 | Baixo e lições | Escolha do time na reta final (US-205). Os baixos de 4 e 5 cordas entram só como dados e funcionam no Explorar, no Praticar, na leitura e no afinador. As **lições** foram escritas para seis cordas na afinação padrão (falam da corda 6, das digitações abertas): com um instrumento de outra afinação, elas aparecem na guitarra, e um aviso diz isso. A regra compara as cordas (`sameTuning`), sem `if` de instrumento. No seletor, os instrumentos com mais cordas vêm primeiro, e depois a ordem alfabética. | US-205, US-202 |
| 94 | Afinações alternativas | Escolha do time na reta final (US-202). Drop D, DADGAD e meio tom abaixo entram como **guitarras de dados**, só para a guitarra elétrica (o violão segue só na afinação padrão). Não ganham digitações de acordes nesta versão: as abertas mudam de forma em cada afinação. As lições aparecem na guitarra padrão, como no baixo. O afinador e as notas de referência já seguem as cordas do instrumento escolhido. | US-202 |
| 95 | Exercícios de ouvido | Escolha do time na reta final (US-604). Reaproveitam as perguntas de identificar intervalo e acorde: o som toca sozinho a cada pergunta, o botão Ouvir repete, e o braço com as notas só aparece depois da resposta, para conferir. Entram na aba Praticar, depois dos treinos com metrônomo: intervalos até a oitava, tríades e acordes com sétima. As respostas contam no progresso e nas estatísticas com o tipo próprio ("Intervalo de ouvido", "Acorde de ouvido"). | US-604 |
| 96 | Responder tocando | Escolha do time na reta final (US-403). Só no exercício de achar a nota, onde a resposta é uma nota: o botão **Responder tocando** liga o microfone, que fica ligado até desligar ou sair do exercício. A nota tocada vale em qualquer oitava e conta como um toque na casa dela na corda pedida. Enquanto ouve, tocar no braço não faz som, para o app não ouvir a si mesmo. Os exercícios de identificar (escolher um nome) seguem pelo toque. | US-403 |
| 97 | Base de acompanhamento | Escolha do time na reta final (US-404). Fica na aba Praticar, entre os exercícios e as técnicas. Seis progressões próprias em `content/progressions/`: I–IV–V–I, I–V–vi–IV, IIm7–V7–I7M, blues de 12 compassos, i–iv–V–i e a cadência andaluza. Um acorde por compasso de 4 tempos, tocado em cada tempo, com a tônica no baixo no primeiro; sem bateria. No tom menor, o V é maior (decisão 63). Mudar a progressão, o tom ou o andamento para a base. | US-404 |
| 98 | Conteúdo avançado | Escolha do time na reta final (US-504). O nível avançado começa com três módulos curtos (escalas simétricas, substituições, improvisação) e quatro lições de texto próprio, com exercícios de identificar e de ouvido. A escala de tons inteiros é escrita como sobre um acorde 7(♭5) (C D E G♭ A♭ B♭), para nenhuma tônica precisar de três acidentes. As escalas novas entram também no seletor do Explorar. Mais lições avançadas podem vir depois, só como conteúdo. | US-504 |
| 99 | Piano e teclado | Escolha do time na reta final (US-204). Dois teclados em `content/instruments/`: 61 teclas (C2–C7) e piano de 88 (A0–C8). No Explorar, o teclado mostra escala ou acorde, com nome, grau ou nada, a tônica em destaque, e tocar uma tecla soa a nota; o teclado rola para os lados no celular. Ficam de fora no teclado: caixas, CAGED, digitações, notas livres e sequências. As outras abas usam a guitarra de 6 cordas em afinação padrão, e as lições dizem isso. Atualiza o ADR-0004. | US-204 |
| 100 | Teclado MIDI | Escolha do time na reta final (US-1105). O MIDI responde o exercício de achar a nota (como o microfone na US-403): a tecla soa e conta em qualquer oitava, na corda pedida. O botão só aparece onde há MIDI (Chrome, Edge e o app desktop); onde não há, avisa ao tentar. Só as notas tocadas, nada de SysEx. Tocar o teclado MIDI no Explorar fica para depois, se fizer falta. | US-1105 |

## Consequência no roadmap
Com o violão no MVP e a leitura antecipada, os releases foram reordenados:
- **R1** MVP web: guitarra elétrica + violão, nível iniciante.
- **R1.1** Sequências montadas no braço e metrônomo clássico (decisões 40 a 42).
- **R2** Leitura: tablatura, partitura, abrir Guitar Pro e MusicXML, intermediário, técnicas, afinador.
- **R3** Desktop (macOS e Windows), com arquivos nativos e MIDI.
- **R4** Baixo, afinações, ouvido, detecção de nota nos exercícios, acompanhamento, avançado.
- **R5** Piano/teclado e exportação de progresso.

O desktop passou do R2 para o R3 por causa da leitura antecipada. Se preferir o desktop antes, inverta R2 e R3 em `04-roadmap.md`; nada na arquitetura depende da ordem.

## Pendências
- Nome definitivo.
- Licença do conteúdo das lições (`content/`), ADR-0009. O código já é MIT.
