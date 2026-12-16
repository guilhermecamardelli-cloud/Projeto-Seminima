# ADR-0007 — Desktop como shell sobre a mesma base web

- **Status:** Aceita. Estratégia em 2026-12-03; shell **Electron**, escolhido pelo PO em 2026-12-15, depois do SP-04.
- **Data:** 2026-12-03
- **Relacionada:** ADR-0001 (PWA)

## Contexto
O produto passou a ter dois alvos: **web (PWA)** e **desktop** (macOS e Windows). O desktop traz ganhos: janela própria, uso sem navegador, abrir arquivos de tab/partitura do computador e teclado MIDI. Há um único desenvolvedor, então manter duas bases de código é inviável.

## Decisão (estratégia)
1. **Uma única base de código.** O app desktop é um **shell** que hospeda a mesma aplicação web.
2. Tudo que depende da plataforma fica atrás de `PlatformServices` em `src/platform/` (armazenamento, arquivos, MIDI, capacidades). A UI e as demais camadas nunca falam com o shell diretamente.
3. O desktop entra no **R3**, depois do MVP web (R1) e da leitura de tab/partitura (R2). Alvos: **macOS e Windows**; o CI gera os dois (matriz de sistemas). A camada `platform/` já nasce no R1 com a implementação web.
4. Recursos exclusivos de desktop **degradam com elegância** na web (RNF-15).

## Alternativas para o shell (a decidir no SP-04)
| | **Electron** | **Tauri** |
|---|---|---|
| Motor de renderização | Chromium embutido (igual em todas as plataformas) | WebView do sistema (WKWebView no macOS, WebView2 no Windows) |
| Consistência de Web Audio/Web MIDI | Alta (mesmo Chromium do Chrome) | Pode variar; verificar suporte a Web MIDI e latência de áudio por plataforma |
| Tamanho do instalador | Maior | Menor |
| Linguagem do back-end do shell | JavaScript/TypeScript | Rust |
| Curva para o autor | Menor (mesma linguagem do resto) | Maior (precisa de Rust) |
| Maturidade e ecossistema | Muito grande | Crescendo |

**Inclinação inicial:** Electron, pela consistência de áudio/MIDI e pela mesma linguagem do projeto. Tauri fica como alternativa se o spike mostrar vantagem clara em tamanho e se o suporte de áudio/MIDI for satisfatório. A decisão final será registrada atualizando este ADR.

## O spike (SP-04)
Em 14/12/2026, a mesma versão web foi empacotada nos dois shells. O protótipo fica na branch descartável `spike/sp-04-desktop`, que não é mesclada (decisão 57). O CI compilou os quatro casos: Electron e Tauri, cada um no macOS (arm64) e no Windows (x64). Depois abriu cada app e mediu o que o motor web oferece.

| | Electron 45 | Tauri 2 |
|---|---|---|
| Instalador no macOS (dmg) | 116 MB | **3 MB** |
| Instalador no Windows | 117 MB (NSIS) | **2,8 MB** (NSIS) ou 3,6 MB (MSI) |
| App aberto com as 4 abas | sim, nos dois sistemas | sim, nos dois sistemas |
| Tempo até a tela inicial | 0,6 s (Mac) e 0,7 s (Win) | 0,7 s (Mac) e 0,4 s (Win) |
| Motor | Chromium 156 nos dois | WebKit (Safari) no Mac, Edge WebView2 no Windows |
| Web Audio | roda; latência-base de 5 ms (Mac) e 10 ms (Win) | roda; latência-base de 3 ms (Mac) e 10 ms (Win). No Mac, o áudio só começa depois de um toque, como no iPhone |
| Microfone (`getUserMedia`) | presente; abriu no teste local | presente; **ainda não testado com microfone real** |
| Web MIDI | sim | **não no Mac** (o WebKit não tem); sim no Windows |
| Service worker | não registra (`app://`), o que não faz falta no desktop | não registra no Mac; registra no Windows |
| Linguagem do shell | JavaScript (main de ~50 linhas) | Rust (~10 linhas) e um JSON de configuração |
| Compilar na máquina do autor | só `npm install` | precisa do Rust instalado (hoje só compila no CI) |
| Atualizações do shell | trocar a versão do Electron a cada ~8 semanas, pela segurança do Chromium | o motor web se atualiza com o sistema |

Achados:
- **O tamanho é a grande diferença:** o Tauri tem cerca de 3 MB, e o Electron, cerca de 116 MB.
- **Funcionalidade:** os dois abrem o app inteiro, guardam o progresso e tocam som.
- **MIDI e testes:** o Electron é o mesmo Chromium dos testes de ponta a ponta (Playwright) e tem Web MIDI. O MIDI só entra no R5 (decisão 83), mas sem ele o Tauri no Mac precisaria de um plugin em Rust.
- **Microfone no Tauri:** no Mac, o Tauri usa o mesmo WebKit do Safari no iPhone, onde o app já foi aprovado pelo PO, incluindo o afinador. Mesmo assim, o microfone dentro de um app WebKit empacotado depende de permissões do sistema e não foi testado.
- **Service worker:** nos dois shells, o registro falha por causa do protocolo próprio. O build do desktop deve deixá-lo de fora, como o ADR-0011 já previa.
- **Erro do CI, não dos shells:** no Windows, o Bash do runner troca o caminho `/` por `C:/Program Files/Git/`. É preciso usar `MSYS_NO_PATHCONV=1` no build.

## Decisão do shell
**Electron** (escolhido pelo PO em 15/12/2026, decisão 85). É a opção de menos risco no que o app tem de central, que é o som:
- usa o mesmo Chromium em que os testes rodam;
- tem Web MIDI para o R5;
- é todo em TypeScript, sem Rust na máquina.

O custo é o tamanho de ~116 MB, que não pesa para uso pessoal, e trocar a versão do Electron com frequência.

**Tauri ficou como alternativa descartada.** Ele seria 40 vezes menor, mas traria o Rust no CI e os riscos no Mac: o WebKit, um plugin para o MIDI no R5 e o microfone.

**Teste do PO (15/12/2026):** o computador do PO não tem microfone embutido, só o de um fone conectado. No iPhone, o afinador ficou em "Toque uma corda solta": o áudio do microfone era criado fora do toque no botão, e o WebKit o deixa pausado. É o mesmo comportamento que o SP-04 mediu no Tauri do Mac, e reforça a escolha de um Chromium no desktop. O defeito vira cartão próprio, e o afinador ganha notas de referência para quem não tem microfone (decisão 86, US-406).

## Segurança (RNF-16)
- Interface sem acesso direto a Node/sistema; isolamento de contexto ativo.
- Ponte mínima e tipada exposta apenas pelos serviços de `platform/` (ex.: abrir arquivo, listar dispositivos MIDI). A primeira é `desktop/preload.cts` (US-1104): só abrir e salvar arquivo pelos diálogos do sistema, com cada pedido conferido no processo principal.
- Carregar apenas conteúdo local empacotado; sem navegação para sites externos.
- Manter o shell e suas dependências atualizados.

## Consequências
- (+) Reaproveitamento total do núcleo, da UI e do conteúdo.
- (+) A camada `platform/` também melhora a testabilidade (implementação em memória).
- (−) Passa a existir pipeline de build e distribuição desktop (instaladores, assinatura/notarização no macOS, atualizações).
- (−) Dois ambientes para testar; mitigado por teste de fumaça e pelo teste de arquitetura.
