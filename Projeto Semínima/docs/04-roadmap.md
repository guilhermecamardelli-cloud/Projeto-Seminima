# 04 — Roadmap e Plano de Sprints

## Releases

| Release | Foco | Histórias principais |
|---|---|---|
| **R1 — MVP (web)** | Guitarra elétrica e violão: núcleo + braço + áudio + exercícios básicos + nível iniciante do zero + notação em letras/solfejo; camada `platform/` | US-101..104, 201, 203, 301..303, 306, 401, 402, 501, 502, 601..603, 901, 1001, 1002, 1101 |
| **R2 — Leitura e intermediário** | Tablatura e partitura, abrir Guitar Pro e MusicXML, intermediário, técnicas | SP-01, US-701, 702, 703, 105, 304, 503, 801, 902 |
| **R3 — Desktop** | App desktop para macOS e Windows, arquivos nativos e MIDI | SP-04, US-1102, 1103, 1104, 1105 |
| **R4** | Baixo, afinações, ouvido, afinador, acompanhamento, avançado | US-205, 202, 403, 404, 604, 504 |
| **R5** | Piano/teclado e exportação de progresso | US-204, 903 |

Cada release deve terminar com algo **usável** pelo autor.

## Sprints sugeridos para o R1
Duração: **1 a 2 semanas** (ajustar à disponibilidade). Capacidade inicial assumida: baixa (~8–10 pontos por sprint); recalibrar após o Sprint 1.

| Sprint | Meta | Histórias |
|---|---|---|
| **S0** | Fundações: repo, stack, CI, estrutura de pastas | US-1002 + setup |
| **S1** | Núcleo musical básico | US-101, 102, 103 |
| **S2** | Acordes + modelo de instrumento + violão | US-104, 201, 203 |
| **S3** | Primeira tela útil: braço com escala + notação | US-301, 302, 306 |
| **S4** | Som: tocar notas e escalas, metrônomo | US-401, 402 |
| **S5** | Acordes no braço + primeiros exercícios | US-303, 601 |
| **S6** | Currículo e lições iniciais + progresso | US-501, 502, 901 |
| **S7** | Mais exercícios + PWA offline | US-602, 603, 1001 |

A história **US-1101** (e o violão, US-203, que é só dados) (camada `platform/`) entra cedo, junto do S2 ou S6 (antes de `progress/` ser implementado, para que já use `KeyValueStore`). Ajustar a capacidade ao incluí-la.

**Marco do MVP:** fim do S7 — o autor consegue estudar o nível iniciante de ponta a ponta, na web.

## Releases seguintes
- **R2 (leitura):** começar pelo **SP-01** (alphaTab, VexFlow, OSMD) e fechar o ADR-0005 antes de US-701/702/703.
- **R3 (desktop):** começar pelo **SP-04** (Electron vs Tauri) e fechar o ADR-0007 antes de US-1102.
- Detalhar os sprints de cada release só ao terminar o anterior.

## Acompanhamento no GitHub
Usar **GitHub Projects** ligado ao repositório: uma issue por história (título com o ID, como `US-103`), critérios de aceite na descrição e colunas `Backlog → Pronto → Em andamento → Em revisão → Feito`. Rótulos por release (`R1`, `R2`...) e por épico.

## Cerimônias (versão individual)
- **Planejamento (30 min):** escolher histórias do sprint e definir a meta.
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
