# 01 — Visão do Produto

> Nome de trabalho: **Semínima**. Provisório.

## Problema
Quem toca por ouvido ou por prática costuma ter lacunas de teoria, e a teoria costuma ser ensinada **desligada do instrumento**: fórmulas de escala em papel, sem ver onde estão as notas no braço. Aplicativos existentes tendem a ser ou cursos em vídeo (passivos) ou ferramentas isoladas (afinador, dicionário de acordes), sem um caminho progressivo que una teoria, braço e prática.

## Proposta de valor
Um caminho de estudo **do básico ao avançado** em que cada conceito teórico é:
1. **explicado** de forma curta,
2. **visualizado no braço** (ou no teclado) de forma interativa,
3. **ouvido** (o app toca o que está mostrando),
4. **praticado** com exercícios que validam a resposta.

## Público
- **Primário (v1):** o autor — guitarrista/violonista desde os 13 anos, com alguma teoria e passagem pelo violão clássico, querendo revisar desde o início.
- **Futuro:** outros músicos autodidatas de nível iniciante a avançado.

## Objetivos do produto
- Cobrir teoria aplicada ao instrumento em níveis: iniciante, intermediário, avançado.
- Ter exercícios com correção automática e registro de progresso.
- Suportar múltiplos instrumentos sem reescrever o núcleo: guitarra elétrica e violão no MVP, depois baixo e piano/teclado.
- Permitir ver as notas em **letras ou solfejo**, à escolha do usuário.
- Ler e mostrar **tablatura e partitura**.
- Funcionar offline e em qualquer dispositivo: **web (PWA)** e **aplicativo desktop** (macOS e Windows), a partir da mesma base de código.
- No desktop, aproveitar recursos extras: abrir arquivos de tablatura/partitura do computador, teclado MIDI e funcionamento sem navegador.

## Objetivos de aprendizado do projeto (meta)
- Praticar o ciclo de engenharia: visão → requisitos → arquitetura → implementação → testes.
- Praticar o papel de PO e rituais ágeis em escala individual.
- Aplicar OOP/abstração, testes e documentação em um domínio real.

## Dentro do escopo (visão completa)
- Teoria: notas, intervalos, escalas, modos, tríades e tétrades, campo harmônico, progressões, ritmo e leitura.
- Visualização: braço (guitarra/violão/baixo), teclado (piano), tablatura, pauta.
- Prática: exercícios de identificação, treino com metrônomo, treino de ouvido, progressões para tocar junto.
- Técnicas: palhetada, legato, bends, vibrato, slides, etc.
- Progresso: níveis, sequência de dias, histórico.

## Fora do escopo (por enquanto)
- Contas de usuário, nuvem e backend.
- Marketplace de lições, comunidade, monetização.
- Gravação e análise de performance completa (além de detecção simples de nota).
- Edição completa de partituras (é leitura/visualização, não editor).
- Apps nativos de celular em lojas (iOS/Android). O celular é atendido pela PWA; reavaliar depois.

## Princípios
1. **Teoria sempre ligada ao instrumento.**
2. **Ver, ouvir, fazer.**
3. **Núcleo de teoria correto antes de interface bonita.**
4. **Começar pequeno**, mas com arquitetura que permita crescer.

## Métricas de sucesso (uso pessoal)
- O autor usa o app em sessões de estudo regulares (ex.: 3x/semana).
- Todas as escalas/acordes do MVP estão corretos (testes passando).
- O autor consegue completar o currículo do nível iniciante dentro do app.

## Riscos
| Risco | Mitigação |
|---|---|
| Escopo grande demais | Roadmap por releases; MVP só com guitarra elétrica e violão, nível iniciante |
| Erro em teoria musical | Núcleo isolado com testes e glossário |
| Complexidade de tab/partitura | Usar bibliotecas maduras; validar com protótipo (spike) |
| Latência de áudio no celular | Medir cedo; requisito não funcional explícito |
| Divergência entre web e desktop | Uma base de código; diferenças só atrás de `platform/`; testes de paridade (RNF-15) |
| Material protegido por direitos autorais num repositório público | Só exercícios originais ou de domínio público; ADR-0009 |
| Custo de manter dois alvos | Desktop é só empacotamento + serviços de plataforma; entra após o MVP web estar estável |
| Abandono por falta de tempo | Sprints curtos, entregas pequenas e usáveis |
