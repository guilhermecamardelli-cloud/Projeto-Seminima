# ADR-0008 — Notação de notas: letras e solfejo

- **Status:** Aceita
- **Data:** 2026-12-04

## Contexto
No Brasil convivem duas formas de nomear notas e acordes: **letras** (C, D, E, F, G, A, B; cifras como Am7) e **solfejo** (Dó, Ré, Mi, Fá, Sol, Lá, Si). O usuário quer poder usar as duas.

## Decisão
1. O **núcleo representa notas sempre por letra, acidente e oitava**, e a altura real em MIDI. Nada no núcleo depende do estilo de exibição.
2. Um módulo `core/notation` converte para exibição conforme um `NotationStyle` (`"letters"` ou `"solfege"`): nota (C → Dó), acidentes (♯ e ♭) e nomes de acordes (Am7 → Lám7).
3. O estilo é uma **configuração do usuário** (`settings.notationStyle`, no documento de progresso; ver `06-arquitetura.md` §4.3), com padrão em letras.
4. Textos de lição usam **marcadores de nota** (por exemplo, `{note:C}`) que a interface resolve conforme o estilo, em vez de nomes escritos fixos.
5. **Convenção de cifras** (decisão do PO, 2026-12-04):
   - No solfejo, **só a raiz muda**; o sufixo da cifra fica igual: Am7 → Lám7, F♯7 → Fá♯7, Bm7(♭5) → Sim7(♭5).
   - O acorde maior com sétima maior é exibido como **"7M"** nos dois estilos: C7M e Dó7M. No código, o tipo continua `maj7`; "7M" é só exibição.
   - Tríade diminuta: **dim** (Bdim); aumentada: **aug** (Caug). O ° fica só nos numerais romanos (vii°). *(Confirmado pelo PO em 2026-12-06, US-104.)*

## Consequências
- (+) Troca de notação sem tocar na teoria nem nos testes de domínio.
- (+) Mesmo conteúdo serve aos dois estilos.
- (−) O conteúdo precisa dos marcadores; revisar lições para evitar nomes fixos.
- (+) A convenção de cifras está fixada (item 5), registrada no glossário e coberta por testes em `core/notation`.
