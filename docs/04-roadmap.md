# 04 — Roadmap e Plano de Sprints

## Releases

| Release | Foco | Histórias principais |
|---|---|---|
| **R1 — MVP (web)** | Guitarra elétrica e violão: núcleo + ritmo básico + graus e I–IV–V da tonalidade maior + braço (com a primeira caixa da pentatônica) + áudio + exercícios básicos + nível iniciante do zero + notação em letras/solfejo + sequência de dias e pontuação; camada `platform/` | US-101..104, 106, 107, 201, 203, 301..303, 305, 306, 401, 402, 501, 502, 601..603, 901, 905, 1001, 1002, 1101 |
| **R2 — Leitura e intermediário** | Tablatura e partitura, abrir Guitar Pro e MusicXML, intermediário (campo harmônico completo, modos, 5 caixas e CAGED), técnicas, estatísticas detalhadas | SP-01, US-701, 702, 703, 105, 304, 503, 801, 902 |
| **R3 — Desktop** | App desktop para macOS e Windows, arquivos nativos e MIDI | SP-04, US-1102, 1103, 1104, 1105 |
| **R4** | Baixo, afinações, ouvido, afinador, acompanhamento, avançado | US-205, 202, 403, 404, 604, 504 |
| **R5** | Piano/teclado e exportação de progresso | US-204, 903 |

Cada release deve terminar com algo **usável** pelo autor.

## Sprints sugeridos para o R1
Duração: **1 a 2 semanas** (ajustar à disponibilidade). Capacidade: **12 a 16 pontos por sprint** (decisão 26), mantida no planejamento do S6 (decisão 31). Total do R1: 98 pontos.

| Sprint | Meta | Histórias | Pontos |
|---|---|---|---|
| **S0** | Fundações: repositório, stack, CI, deploy no GitHub Pages, estrutura de pastas, `LICENSE` (MIT), GitHub Projects | US-1002 + setup | 3 |
| **S1** | Núcleo musical básico | US-101, 102, 103 | 13 |
| **S2** | Acordes + modelo de instrumento + violão + camada `platform/` | US-104, 201, 203, 1101 | 15 |
| **S3** | Primeira tela útil: braço com escala, primeira caixa da pentatônica, notação e os dois visuais | US-301, 302, 305, 306, 307 | 16 |
| **S4** | Som, metrônomo, ritmo e graus da tonalidade | US-401, 402, 106, 107 | 14 |
| **S5** | Acordes no braço + primeiros exercícios | US-303, 601, 602 | 13 |
| **S6** | Currículo, lições dos módulos 1 a 3 + progresso | US-501, 502, 901 | 13 |
| **S7** | Treino com metrônomo, lições dos módulos 4 e 5, sequência e pontuação, PWA offline; folga para estabilizar | US-603, 505, 905, 1001 | 11 |

A **US-1101** (camada `platform/`) fica no S2 para existir bem antes de `progress/` (S6), que já nasce usando `KeyValueStore`. A US-106 (ritmo) fica no S4, junto do metrônomo, que a usa. A US-107 (graus) e a US-305 (primeira caixa) vêm antes do S6 porque as lições 3.3, 3.5 e 4.6 do currículo dependem delas. No S5, a ordem foi US-303 → US-601 → US-602: a US-601 cria o motor de exercícios e a aba Praticar que a US-602 reaproveita. O `identify-chord` acabou mostrando as notas do acorde numa posição de mão, e não as digitações da US-303 (retrospectiva do Sprint 5). No S6, a ordem é US-501 → US-502 → US-901: as lições precisam do formato e da tela da US-501, e o progresso salva a lição concluída que ela cria. A US-502 foi dividida (decisão 35): os módulos 4 e 5 viraram a US-505, no S7, depois da US-603, que o módulo 5 usa. O S7 continua mais leve: sobra espaço para corrigir o que aparecer ao estudar o currículo de ponta a ponta.

**Marco do MVP:** fim do S7 — o autor consegue estudar o nível iniciante de ponta a ponta, na web.

## Releases seguintes
- **R2 (leitura):** começar pelo **SP-01** (alphaTab, VexFlow, OSMD) e fechar o ADR-0005 antes de US-701/702/703.
- **R3 (desktop):** começar pelo **SP-04** (Electron vs Tauri) e fechar o ADR-0007 antes de US-1102.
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
