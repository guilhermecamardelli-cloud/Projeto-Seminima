# ADR-0005 — Biblioteca para tablatura e partitura

- **Status:** Aceita
- **Data:** 2026-12-03 (proposta); 2026-12-13 (decisão, após o SP-01)

## Contexto
O app precisa exibir tablatura e partitura (R2), sincronizadas com o som. Escrever um renderizador do zero é caro e fora do foco.

## Candidatas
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

## O spike (SP-01)
Um protótipo, numa branch descartável que não foi mesclada (decisão 57), desenhou com cada biblioteca a mesma sequência no formato do app (US-310): 11 passos em 2 compassos, com acorde, pausa e figuras de semínima a semicolcheia. Cada página tocava a sequência com o nosso `AudioEngine` e destacava o passo que soava. Os arquivos Guitar Pro e MusicXML do teste foram feitos pelo time, com uma frase própria (ADR-0009). Versões testadas: alphaTab 1.9.0, VexFlow 5.11.0, OSMD 3.0.0.

| Critério | alphaTab | VexFlow | OSMD |
|---|---|---|---|
| 1. Tab e pauta | Sim, juntas e com a tablatura rítmica | Sim, mas a diagramação, as barras e as quebras de linha ficam com o app | Sim, a partir de um MusicXML com a pauta de tablatura |
| 2. Cursor com o nosso som | Sim, pelas posições de cada tempo (`boundsLookup`) | Sim, pelo SVG de cada nota | Sim, pelo cursor próprio, só para a frente |
| 3. Licença | MPL-2.0; a fonte Bravura é OFL-1.1 | MIT | BSD-3-Clause |
| 4. Tamanho somado ao app (gzip) | ~305 kB de código + 313 kB da fonte (woff2) | ~475 kB (fontes embutidas) | ~387 kB |
| 4. Desenho no Mac (1ª vez / de novo) | 143 / 12 ms | 25 / ~10 ms | 75 / ~22 ms |
| 4. Desenho no iPhone (1ª vez / de novo) | 14 / 16 ms | 22 ms / — | 39 ms / — |
| 5. Integração com os nossos dados | Simples: gera alphaTex, e a numeração das cordas é a mesma (1 é a mais fina) | Direta, mas cada detalhe do desenho é código nosso | Exige gerar MusicXML (cerca de 40 linhas) |
| 6. Guitar Pro / MusicXML | Os dois (Guitar Pro 3 a 7) | Nenhum | Só MusicXML |
| 7. Oitava acima do som | Automática para guitarra, e lê a clave com o 8 do MusicXML | À mão | Pela clave com o 8 do MusicXML |

No iPhone, a primeira abertura da página da alphaTab levou de 8 a 13 s até o desenho. O registro da própria biblioteca mostrou para onde foi o tempo:
- até 6,3 s: baixar os scripts, sem compressão, por uma rede de teste lenta (o Mac estava no cabo e no Wi-Fi ao mesmo tempo);
- mais 4,3 s: baixar a fonte de notação;
- mais 1,8 s: iniciar o worker, que carrega o código da biblioteca de novo;
- 14 ms: desenhar.

Visto no iPhone pelo PO, o desenho da VexFlow e o da OSMD sem ajustes foram considerados ruins de ler, e o da alphaTab, bem melhor.

## Decisão
**alphaTab**, aprovada pelo PO em 13/12/2026, depois do SP-01. É a única que abre Guitar Pro (decisão 14), já desenha tablatura de guitarra com o ritmo e os sinais de técnica que a US-801 vai usar, e quebra as linhas sozinha a 360 px. Fica isolada atrás de uma camada de adaptação própria (`ScoreRenderer`), para poder trocar.

## Consequências
- (+) Uma biblioteca só para a tablatura (US-701), a pauta (US-702) e a abertura de arquivos (US-703).
- (+) Desenhar é rápido também no iPhone (14 a 16 ms neste exemplo).
- (−) É a maior das três: cerca de 620 kB com a fonte, que o app instalado guarda no celular (ADR-0011). Para não pesar na abertura do app, ela só é carregada (`import()` dinâmico) quando uma tablatura ou pauta aparece.
- (−) A primeira abertura depende de baixar o código e a fonte. A US-701 mede isso no site publicado e testa desligar o worker (`core.useWorkers: false`), que evita carregar o código duas vezes.
- **Licenças:** a MPL-2.0 vale por arquivo. Usar a biblioteca sem mudanças num app MIT é permitido; um arquivo da alphaTab que o projeto alterar continua MPL, com o código publicado. A fonte Bravura (OFL-1.1) vai junto com o texto da licença. O banco de sons da alphaTab (2,2 MB) não é publicado, porque o som vem do nosso `AudioEngine` (ADR-0006).
- **Arquitetura:** só `ui/score/` importa a alphaTab; uma regra do dependency-cruiser garante isso. A pasta da fonte é informada à biblioteca (`core.fontDirectory`): sem ela, a versão publicada procura a fonte ao lado do script e não desenha nada.
- **Para a US-701:** um passo que atravessa a barra de compasso precisa virar duas notas ligadas. Essa divisão é regra musical e fica em `core/`, não no adaptador.
- **Crédito da alphaTab (visto na US-701):** numa partitura com mais de 10 compassos, a alphaTab desenha "♪ alphaTab.net" acima da pauta. O aviso da biblioteca pede que esse crédito continue visível: ele não pode ser escondido, coberto nem cortado sem permissão dos mantenedores. O app não esconde o crédito, e a área da tablatura rola em vez de cortar.
- **Carregamento (US-701):** o app importa só o núcleo da biblioteca (`@coderline/alphatab/core`). A entrada principal traria também o worker e o worklet de som, mais 1,2 MB que o app não usa.
