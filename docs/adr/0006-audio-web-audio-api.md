# ADR-0006 — Áudio com Web Audio API atrás de uma interface

- **Status:** Aceita
- **Data:** 2026-12-03

## Contexto
O app precisa tocar notas, escalas, acordes e um metrônomo preciso, sem carregar muitos arquivos de áudio.

## Decisão
Usar a **Web Audio API** (síntese, ex.: osciladores com envelope, ou amostras leves) acessada apenas por uma interface `AudioEngine`. O metrônomo e as sequências agendam eventos no relógio do `AudioContext` (agendamento "lookahead"), nunca por `setTimeout` direto.

## Alternativas
- Biblioteca de áudio (ex.: Tone.js): acelera, mas adiciona dependência; pode ser adotada **atrás da mesma interface** se a síntese própria for insuficiente.
- Arquivos de amostras de instrumento: soam melhor, mas pesam e exigem licença; considerar depois.

## Consequências
- (+) Sem dependências pesadas no MVP; precisão rítmica adequada.
- (−) O timbre sintetizado será simples; aceitável no MVP.
- (−) Navegadores exigem gesto do usuário para iniciar o áudio; tratar na interface.
