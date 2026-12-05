# Semínima (nome provisório)

App de aulas de guitarra para **web (PWA) e desktop**: teoria musical aplicada ao braço, com exercícios e técnicas, do iniciante ao avançado. O MVP (R1) é web, com guitarra elétrica e violão; a leitura de tab/partitura vem no R2 e o desktop (macOS e Windows) no R3.

**Status:** Sprint 0 (fundações): projeto montado, CI e deploy configurados; nenhuma funcionalidade ainda.

**Versão web:** https://guilhermecamardelli-cloud.github.io/Projeto-Seminima/ (depois do primeiro deploy).

## Licença
O código é distribuído sob a licença **MIT** (arquivo `LICENSE`, criado no Sprint 0). O conteúdo das lições (`content/`) ainda não tem licença definida e, até lá, tem todos os direitos reservados (ver `docs/adr/0009-repositorio-publico-e-licenca.md`).

## Documentação
Comece por `CLAUDE.md` e depois `docs/01-visao-produto.md`. O índice está no `CLAUDE.md`.

## Como rodar
Requer Node.js 24 (ver `.nvmrc`).

```bash
npm install
npm run dev
```

Antes de abrir um PR: `npm run check`. Demais comandos em `docs/10-convencoes.md`.
