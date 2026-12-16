# 04 — Roadmap e Plano de Sprints

## Releases

| Release | Foco | Histórias principais |
|---|---|---|
| **R1 — MVP (web)** | Guitarra elétrica e violão: núcleo + ritmo básico + graus e I–IV–V da tonalidade maior + braço (com a primeira caixa da pentatônica) + áudio + exercícios básicos + nível iniciante do zero + notação em letras/solfejo + sequência de dias e pontuação; camada `platform/` | US-101..104, 106, 107, 201, 203, 301..303, 305, 306, 309, 401, 402, 501, 502, 505, 601..603, 901, 905, 1001, 1002, 1101 |
| **R1.1 — Criar no braço** | Sequências de notas montadas pelo usuário e metrônomo clássico no visual Madeira | US-308, 310, 311 |
| **R2 — Leitura e intermediário** | Tablatura e partitura, abrir Guitar Pro e MusicXML, intermediário (campo harmônico completo, modos, 5 caixas e CAGED), técnicas, afinador simples, estatísticas detalhadas | SP-01, SP-03, US-701, 702, 703, 405, 105, 304, 503, 801, 902, 312, 1003 |
| **R2.1** | Pendências do R2, quando houver folga num sprint | US-313, 802 |
| **R3 — Desktop** | App desktop para macOS e Windows, com progresso no mesmo formato e arquivos nativos | SP-04, US-1102, 1103, 1104 |
| **R4** | Baixo, afinações, ouvido, detecção de nota nos exercícios, acompanhamento, avançado | US-205, 202, 403, 404, 604, 504 |
| **R5** | Piano/teclado, teclado MIDI e exportação de progresso | US-204, 1105, 903 |

Cada release deve terminar com algo **usável** pelo autor.

## Sprints do R1, do R1.1 e do começo do R2
Duração: **1 a 2 semanas** (ajustar à disponibilidade). Capacidade: **12 a 16 pontos por sprint** (decisão 26), mantida no planejamento do S6 (decisão 31). Total do R1: 101 pontos, com a US-309 (decisão 39); o R1.1 soma mais 12, com a US-310 dividida em duas (decisão 53) e os ajustes do Madeira (decisão 54).

| Sprint | Meta | Histórias | Pontos |
|---|---|---|---|
| **S0** | Fundações: repositório, stack, CI, deploy no GitHub Pages, estrutura de pastas, `LICENSE` (MIT), GitHub Projects | US-1002 + setup | 3 |
| **S1** | Núcleo musical básico | US-101, 102, 103 | 13 |
| **S2** | Acordes + modelo de instrumento + violão + camada `platform/` | US-104, 201, 203, 1101 | 15 |
| **S3** | Primeira tela útil: braço com escala, primeira caixa da pentatônica, notação e os dois visuais | US-301, 302, 305, 306, 307 | 16 |
| **S4** | Som, metrônomo, ritmo e graus da tonalidade | US-401, 402, 106, 107 | 14 |
| **S5** | Acordes no braço + primeiros exercícios | US-303, 601, 602 | 13 |
| **S6** | Currículo, lições dos módulos 1 a 3 + progresso | US-501, 502, 901 | 13 |
| **S7** | Treino com metrônomo, lições dos módulos 4 e 5, sequência e pontuação, PWA offline, notas livres no braço | US-603, 505, 905, 1001, 309 | 14 |
| **S8** (R1.1) | Montar, tocar e salvar sequências no braço + metrônomo clássico; ajustes do visual Madeira | #68, US-310, 311, 308 | 12 |
| **S9** (R2) | Escolher a biblioteca de tablatura e partitura, ver as sequências como tablatura, modos e campo harmônico completo | SP-01, US-701, US-105 | 16 |
| **S10** (R2) | Fechar a leitura: partitura e abrir Guitar Pro e MusicXML, com os ajustes pequenos antes | #86, #84, US-1003, US-312, US-702, US-703 | 16 |
| **S11** (R2) | Braço intermediário e acompanhamento: 5 caixas e CAGED, estatísticas, técnicas | US-304, US-902, US-801 | 13 |
| **S12** (R2) | Fechar o R2: conteúdo intermediário e afinador | US-503, SP-03, US-405 | 10 |
| **S13** (R3) | Escolher o shell desktop e instalar o app no Mac e no Windows, com o progresso migrando entre web e desktop | SP-04, US-1102, US-1103 | 14 |

A **US-1101** (camada `platform/`) fica no S2 para existir bem antes de `progress/` (S6), que já nasce usando `KeyValueStore`. A US-106 (ritmo) fica no S4, junto do metrônomo, que a usa. A US-107 (graus) e a US-305 (primeira caixa) vêm antes do S6 porque as lições 3.3, 3.5 e 4.6 do currículo dependem delas. No S5, a ordem foi US-303 → US-601 → US-602: a US-601 cria o motor de exercícios e a aba Praticar que a US-602 reaproveita. O `identify-chord` acabou mostrando as notas do acorde numa posição de mão, e não as digitações da US-303 (retrospectiva do Sprint 5). No S6, a ordem é US-501 → US-502 → US-901: as lições precisam do formato e da tela da US-501, e o progresso salva a lição concluída que ela cria. A US-502 foi dividida (decisão 35): os módulos 4 e 5 viraram a US-505, no S7, depois da US-603, que o módulo 5 usa. A folga que o S7 tinha para corrigir o que aparecer ao estudar o currículo de ponta a ponta passou para o S8 (decisão 41). No S7, a ordem é US-1001 → US-309 → US-603 → US-505 → US-905 (decisão 44): a instalação vem primeiro porque, no iPhone, o app instalado costuma guardar os dados separado do Safari, e o progresso feito antes ficaria para trás. A US-905 vem por último porque conta as rodadas do treino com metrônomo. No S8, a ordem é #68 → US-310 → US-311 → US-308 (decisão 54): os ajustes do Madeira são pequenos e vêm antes da US-308, que mexe no mesmo visual; a US-310 amplia a US-309, e a US-311 salva o que ela monta. A tablatura e a partitura começam no R2, logo depois do S8. No S9, a ordem é SP-01 → US-701 → US-105 (decisão 55): o spike escolhe a biblioteca que a US-701 usa, e a US-105, só do núcleo, não depende dela. Se o spike mostrar que a US-701 não cabe no sprint, ela passa para o S10 e a US-105 sobe. No S10, a ordem é #86 → #84 → US-1003 → US-312 → US-702 → US-703 (decisão 67): os ajustes pequenos vêm antes, e a versão na tela entra cedo para servir aos testes no celular das histórias seguintes. A US-703 vem depois da US-702 porque o arquivo aberto aparece como tablatura e pauta.

**Marco do MVP:** fim do S7 — o autor consegue estudar o nível iniciante de ponta a ponta, na web. **Alcançado em 13/12/2026**, com os 14 pontos do S7 entregues (retrospectiva do Sprint 7).

**Marco do R1.1:** fim do S8 — o autor monta, toca e salva sequências no braço, e o visual Madeira tem o metrônomo de pêndulo. **Alcançado em 13/12/2026**, com os 12 pontos do S8 entregues (retrospectiva do Sprint 8).

**Reta final do R2 (decidida pelo PO em 14/12/2026):** o time fecha o R2 sem esperar o PO a cada história: decide as escolhas de produto pela opção recomendada, registra em `docs/11`, mescla com a CI verde e para quando o uso semanal chegar a 50%. O S10 terminou em 14/12/2026 com os 16 pontos; o S11 e o S12 foram planejados pelo time na mesma regra e terminaram no mesmo dia, com o R2 completo (retrospectiva dos Sprints 10 a 12). O ADR-0012 (afinador) foi aprovado pelo PO.

**Primeiro sprint do R2:** o S9 entregou os 16 pontos em 14/12/2026: a alphaTab escolhida (ADR-0005), a tablatura das sequências e o campo harmônico completo (retrospectiva do Sprint 9).

## Releases seguintes
- **R2 (leitura):** começar pelo **SP-01** (alphaTab, VexFlow, OSMD) e fechar o ADR-0005 antes de US-701/702/703. **Fechado em 13/12/2026: alphaTab** (decisão 59). As sequências da US-310 são um bom primeiro conteúdo para a tablatura. O **SP-03** vem antes do afinador (US-405).
- **R3 (desktop):** começar pelo **SP-04** (Electron vs Tauri) e fechar o ADR-0007 antes de US-1102. **Planejado em 14/12/2026** (decisões 80 a 84): o S13 traz SP-04 → US-1102 → US-1103. O S14 traz a US-1104 (5 pontos) e, na folga, as pendências do R2.1 (US-313 e US-802); ele é detalhado ao fim do S13. O fluxo volta ao normal: o PO aprova cada mesclagem e testa cada história.
- Detalhar os sprints de cada release só ao terminar o anterior.

## Acompanhamento no GitHub
Usar **GitHub Projects** ligado ao repositório: uma issue por história (título com o ID, como `US-103`), critérios de aceite na descrição e colunas `Backlog → Pronto → Em andamento → Em revisão → Feito`. Rótulos por release (`R1`, `R2`...) e por épico.

## Cerimônias (versão individual)
- **Planejamento (30 min):** escolher histórias do sprint e definir a meta. Para cada história, conferir se todos os critérios podem ser atendidos com o que já existe ou entra no mesmo sprint, e listar o que ela precisa fora do código (contas, permissões, configurações).
- **Revisão (15 min):** demonstrar o que ficou pronto (a si mesmo ou em vídeo/print).
- **Retrospectiva (15 min):** o que funcionou, o que não, uma ação de melhoria. Registrar em `docs/retros/` (uma nota por sprint).
- **Refinamento (contínuo):** manter o backlog ordenado e as próximas histórias com critérios claros.

## Definition of Ready (para entrar no sprint)
- História com critérios de aceite claros.
- Dependências conhecidas.
- Tamanho estimado e cabível em um sprint.

## Definition of Done
Ver `docs/09-plano-testes.md`.

## Quadro (Kanban simples)
`Backlog → Pronto para sprint → Em andamento → Em revisão → Feito`
Pode ser o GitHub Projects ligado ao repositório.

**Reta final (16/12):** o R4 (US-205, 202, 604, 403, 404, 504) e o R5 (US-204, 1105) foram feitos de uma vez, pelo time, com as escolhas de produto pela opção recomendada (decisões 93 a 100) e o teste do PO depois. A US-903 do R5 já estava coberta pela US-1103 (exportar e importar o progresso em arquivo, no mesmo formato na web e no desktop) e foi fechada sem código. O teste do PO dos 11 cartões passou no mesmo dia, na versão aaa8048, e fechou o projeto (retrospectiva final).
