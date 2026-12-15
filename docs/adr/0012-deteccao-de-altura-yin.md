# ADR-0012 — Detecção de altura do afinador: YIN no aparelho

- **Status:** Aceita (aprovada pelo PO em 14/12/2026, após o SP-03)
- **Data:** 2026-12-14
- **Relacionada:** SP-03, US-405, ADR-0006 (áudio), ADR-0007 (plataforma), RNF de privacidade

## Contexto
O afinador (US-405) precisa dizer que nota a corda está tocando e quantos cents ela está acima ou abaixo. A corda mais grave da guitarra (E2) tem 82 Hz, e o baixo (R4) desce até 41 Hz. O critério de aceite pede: microfone só com o afinador aberto, nada gravado nem enviado.

## O spike (SP-03)
`spike/sp-03/compare.ts` compara as duas opções do backlog em notas sintéticas parecidas com uma corda dedilhada: seis harmônicos, a fundamental **mais fraca** que o segundo harmônico (como numa corda de verdade) e três níveis de ruído. São 8 alturas, das cordas soltas a B5, 5 amostras cada, num quadro de 2048 amostras a 48 kHz (43 ms).

| Algoritmo | Dentro de 5 cents | Pior erro | Tempo por quadro |
|---|---|---|---|
| Autocorrelação simples | 76 de 120 | 3987 cents (erro de oitava) | 2,6 ms |
| **YIN** | **117 de 120** | **6 cents** | 2,1 ms |

A autocorrelação simples erra a oitava quando o segundo harmônico é mais forte, justamente o caso da guitarra. O YIN (diferença normalizada com limiar e interpolação parabólica) evita esse erro e é tão rápido quanto ela: 2 ms por quadro cabem com folga entre dois quadros de 43 ms.

## Alternativas
1. **YIN escrito no projeto, em TypeScript puro.** Cerca de 50 linhas, testável no `core` com sinais sintéticos, sem dependência.
2. **Autocorrelação simples.** Mais curta, mas erra a oitava (ver o spike).
3. **Biblioteca pronta (por exemplo `pitchy`, que usa McLeod/MPM).** Menos código nosso, mais uma dependência para um trecho pequeno e central.
4. **Serviço externo.** Fora de questão: o áudio sairia do aparelho.

## Decisão
Usar o **YIN escrito no projeto**:
- `core/tuning/` recebe um quadro de amostras (`Float32Array` e a taxa) e devolve a frequência, ou nada se não houver nota clara; e converte frequência em nota mais próxima e cents. Puro, sem Web Audio (regra 1).
- O microfone fica atrás de `PlatformServices.microphone` (regra 7): `open()` devolve uma fonte de quadros e `close()` desliga a trilha. A versão web usa `getUserMedia` e um `AnalyserNode`; nada é gravado, os quadros só passam pela memória.
- A `ui` abre o microfone ao abrir o afinador e o fecha ao sair, e mostra um aviso sem microfone ou sem permissão.

## Consequências
- (+) Sem dependência nova, e o algoritmo é testado com sinais de frequência conhecida.
- (+) Nada sai do aparelho; funciona offline.
- (+) O desktop (R3) troca só a implementação de `microphone`.
- (−) Um quadro de 2048 amostras basta para a guitarra (acima de 47 Hz). O baixo de 5 cordas (B0, 31 Hz) vai precisar de um quadro maior; o tamanho fica como parâmetro.
- (−) O spike usou sinais sintéticos. A precisão com microfone de celular e ruído de ambiente só será vista no teste do PO com a US-405.
