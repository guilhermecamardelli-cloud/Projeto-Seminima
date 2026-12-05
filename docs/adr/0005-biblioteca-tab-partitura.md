# ADR-0005 — Biblioteca para tablatura e partitura

- **Status:** Proposta (decidir após o spike SP-01)
- **Data:** 2026-12-03

## Contexto
O app precisa exibir tablatura e partitura (R2), idealmente sincronizadas com o áudio. Escrever um renderizador do zero é caro e fora do foco.

## Candidatas (a avaliar)
- **alphaTab:** renderiza tablatura e partitura, lê formatos como Guitar Pro e tem reprodução integrada.
- **VexFlow:** biblioteca de renderização de notação; mais baixo nível e flexível.
- **OpenSheetMusicDisplay (OSMD):** renderiza MusicXML; foco em partitura.

## Critérios do spike
1. Mostra tab **e** pauta do mesmo trecho.
2. Sincroniza cursor com áudio.
3. Licença compatível com o uso pretendido (verificar a licença vigente de cada uma).
4. Tamanho do bundle e desempenho no celular.
5. Facilidade de integração com o nosso modelo de dados (`Pitch`, instrumento).
6. Abre arquivos **Guitar Pro** e **MusicXML** (decisão de produto 14).
7. Mostra a pauta de guitarra/violão escrita uma oitava acima do som real (decisão 16).

## Decisão
**Pendente.** Realizar SP-01 no início do R2. Seja qual for a escolha, isolá-la atrás de uma camada de adaptação própria (`ScoreRenderer`) para poder trocar.

## Consequências
- (+) Decisão baseada em evidência.
- (−) Adia a definição; o R1 não depende dela.
