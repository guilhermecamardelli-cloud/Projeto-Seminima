# 09 — Plano de Testes e Definição de Pronto

## Estratégia (pirâmide)
| Nível | O que testa | Ferramenta | Onde |
|---|---|---|---|
| **Unitário** | Regras musicais, mapeamento de instrumento, geração/validação de exercícios | Vitest | `src/core/**`, `src/exercises/**` |
| **Componente** | Renderização do braço, lição, exercício | Vitest + Testing Library | `src/ui/**` |
| **Integração** | Carregar lição → mostrar no braço → exercício → salvar progresso | Vitest | `tests/integration/` |
| **E2E (leve)** | Fluxo principal no navegador: hoje, montar uma sequência e conferir a pauta, a tablatura e o destaque desenhados (US-702, decisão 69), no computador e em 360 px | Playwright | `tests/e2e/` |
| **Manual** | Áudio, latência, uso no celular, offline | Checklist por release | `docs/` |

O foco está no **núcleo** (RNF-01): muita cobertura, testes rápidos e sem DOM.

## Casos de teste essenciais do núcleo (exemplos)
**Notas e MIDI:** E2→40, A4→69, C4→60; 69→440 Hz; C#4 e Db4 têm o mesmo MIDI.
**Intervalos:** C→E = 3ª maior (4 semitons); C→G = 5ª justa (7); E→B♭ = 5ª diminuta (6).
**Escalas:**
- C maior = C D E F G A B.
- G maior = G A B C D E F♯ (grafia com F♯, não G♭).
- F♯ maior contém E♯ (grafia correta).
- A menor natural = A B C D E F G.
- A pentatônica menor = A C D E G.
**Acordes:** Cmaj7 = C E G B; Am7 = A C E G; G7 = G B D F; Bm7(♭5) = B D F A.
**Ritmo:** em 4/4, semínima = 1 tempo, colcheia = 1/2, semicolcheia = 1/4; semínima a 60 BPM = 1 s; colcheia a 120 BPM = 0,25 s; 3/4 tem 3 tempos com acento no 1º.
**Graus da tonalidade maior:** C maior → I–IV–V = C, F, G; G maior → G, C, D; F♯ maior → F♯, B, C♯; vii° de C maior = B diminuto; ii de D maior = Em.
**Primeira caixa da pentatônica:** A menor → caixa 1 a partir do 5º traste (tônica na corda 6), todas as notas pertencem à escala; a mesma forma é a pentatônica de C maior; tônica que exige trastes altos ou perto da pestana gera caixa válida dentro do braço.
**Digitações:** cada digitação de `content/voicings/` só soa notas do acorde, contém a raiz e só usa trastes existentes no instrumento.
**Instrumento:** guitarra padrão, corda 6 traste 0 = E2; corda 6 traste 5 = A2 (igual à corda 5 solta); corda 2 traste 1 = C4; dada a nota A3, lista todas as posições no braço.
**Exercícios:** `find-note` nunca gera pergunta com resposta inexistente; `check` aceita todas as posições equivalentes (a mesma nota em cordas diferentes), quando a regra do exercício permitir.
**Progresso:** salvar e recarregar mantém os dados, incluindo `settings`; dado de versão antiga é migrado.

**Notação:** C→Dó, D→Ré, E→Mi, F→Fá, G→Sol, A→Lá, B→Si; C♯→Dó♯; B♭→Si♭; Am7→Lám7; F♯7→Fá♯7; Bm7(♭5)→Sim7(♭5); Cmaj7 → "C7M" em letras e "Dó7M" em solfejo; trocar o estilo não altera nenhuma altura (MIDI).
**Sequência e pontuação:** com relógio simulado, estudar em dias seguidos soma a sequência; pular um dia zera; a virada de dia usa o fuso local; cada acerto soma pontos.
**Violão:** afinação padrão tem as mesmas cordas soltas da guitarra; posição ↔ nota funciona nos dois instrumentos com o mesmo código.
**Pauta:** nota real E2 aparece escrita uma oitava acima (E3) na pauta de guitarra/violão.

## Testes de propriedade (opcional, avançado)
- Para qualquer nota e escala, o número de notas geradas bate com a fórmula.
- `noteAt(position)` e `positionsOf(note)` são inversos.

## Critérios de qualidade
- Cobertura mínima: **≥ 90% em `src/core/`**, ≥ 70% no restante.
- Nenhum teste dependente de relógio/áudio real (usar relógio simulado).
- Lint e checagem de tipos sem erros.

## Definition of Done (história pronta)
- [ ] Critérios de aceite da história atendidos.
- [ ] Testes escritos e passando (unitários; integração quando fizer sentido).
- [ ] Sem erros de lint e de tipos.
- [ ] Termos novos incluídos no glossário.
- [ ] Decisão arquitetural nova registrada em ADR.
- [ ] Documentação afetada atualizada (backlog, arquitetura).
- [ ] Revisado (PR) e mesclado; CI verde; deploy funcionando.
- [ ] Testado manualmente no desktop e em um celular de verdade (quando envolver UI/áudio). O teste no celular é feito no site publicado, depois do merge, abrindo o app **duas vezes**: a primeira baixa a versão nova e a segunda a mostra (ADR-0011); até ele passar, o cartão fica em "Em revisão".

## Paridade web e desktop (RNF-15)
- A mesma suíte unitária, de componentes e de integração roda contra `createInMemoryPlatform()`.
- Teste de arquitetura: falha se algo fora de `src/platform/` importar `localStorage`, `window.electron` ou módulos do shell.
- A partir do R3: **teste de fumaça do desktop** (macOS e Windows) (abrir o app, carregar uma lição, tocar uma nota, salvar progresso, fechar e reabrir) automatizado no CI quando viável; caso contrário, no checklist manual.

## Checklist manual por release
- Áudio toca após o primeiro clique; volume e mudo funcionam.
- Metrônomo estável por 2 minutos sem desvio perceptível.
- Funciona em modo avião após o primeiro acesso.
- Troca de versão: com o app já aberto uma vez, publicar (ou montar) uma versão com um texto diferente; a abertura seguinte à que baixou a nova mostra o texto novo. Repetir também ao atualizar o `vite-plugin-pwa` (ADR-0011).
- Layout usável em 360 px.
- Navegação por teclado nos controles principais.
- (R3+) No app desktop: instalar/abrir em macOS e Windows, funcionar offline, áudio com latência aceitável, progresso salvo entre execuções.
