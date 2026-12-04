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

## Consequência no roadmap
Com o violão no MVP e a leitura antecipada, os releases foram reordenados:
- **R1** MVP web: guitarra elétrica + violão, nível iniciante.
- **R2** Leitura: tablatura, partitura, abrir Guitar Pro e MusicXML, intermediário, técnicas.
- **R3** Desktop (macOS e Windows), com arquivos nativos e MIDI.
- **R4** Baixo, afinações, ouvido, afinador, acompanhamento, avançado.
- **R5** Piano/teclado e exportação de progresso.

O desktop passou do R2 para o R3 por causa da leitura antecipada. Se preferir o desktop antes, inverta R2 e R3 em `04-roadmap.md`; nada na arquitetura depende da ordem.

## Pendências
- Nome definitivo.
- Licença do repositório (proposta no ADR-0009).
