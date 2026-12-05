# ADR-0003 — Conteúdo (lições e exercícios) em arquivos de dados

- **Status:** Aceita
- **Data:** 2026-12-03

## Contexto
O currículo vai crescer muito (iniciante a avançado, vários instrumentos). Escrever lições no código tornaria a manutenção difícil e misturaria texto pedagógico com lógica.

## Decisão
Lições, textos e parâmetros de exercícios ficam em `content/` como **JSON (metadados)** e **Markdown (texto)**. O código apenas carrega e valida esses arquivos (com esquema, ex.: Zod).

## Consequências
- (+) Escrever currículo não exige programar; facilita revisão como "conteúdo".
- (+) Possibilita traduzir e, no futuro, carregar conteúdo remoto.
- (−) Precisa de validação para evitar dados quebrados; falha deve ser clara no carregamento.
