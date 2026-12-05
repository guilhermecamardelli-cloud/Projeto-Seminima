# ADR-0007 — Desktop como shell sobre a mesma base web

- **Status:** Aceita (estratégia). **Proposta** (escolha do shell: Electron ou Tauri, a fechar após o spike SP-04).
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

## Segurança (RNF-16)
- Interface sem acesso direto a Node/sistema; isolamento de contexto ativo.
- Ponte mínima e tipada exposta apenas pelos serviços de `platform/` (ex.: abrir arquivo, listar dispositivos MIDI).
- Carregar apenas conteúdo local empacotado; sem navegação para sites externos.
- Manter o shell e suas dependências atualizados.

## Consequências
- (+) Reaproveitamento total do núcleo, da UI e do conteúdo.
- (+) A camada `platform/` também melhora a testabilidade (implementação em memória).
- (−) Passa a existir pipeline de build e distribuição desktop (instaladores, assinatura/notarização no macOS, atualizações).
- (−) Dois ambientes para testar; mitigado por teste de fumaça e pelo teste de arquitetura.
