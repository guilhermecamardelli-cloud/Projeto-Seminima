# ADR-0009 — Repositório público, uso pessoal e licenciamento

- **Status:** Aceita para o código (MIT). Licença do conteúdo das lições **em aberto**.
- **Data:** 2026-12-04 (licença do código decidida em 2026-12-04)

## Contexto
O repositório será **público** e o projeto é de **uso pessoal** (sem monetização e sem contas). Um repositório público sem licença continua protegido por direitos autorais: ninguém pode reutilizá-lo legalmente. Além disso, o projeto lida com tablaturas e partituras, que costumam ser protegidas.

## Decisão
1. **Não versionar material protegido:** tablaturas, partituras, arquivos Guitar Pro, MusicXML, áudios e imagens de músicas com direitos autorais. Exercícios e lições são **originais** ou de **domínio público**.
2. Arquivos de teste de tab/partitura são criados por nós ou de domínio público.
3. Sem segredos no repositório (chaves, tokens). Dados do usuário não vão para o repositório.
4. Preferir **bibliotecas com licença permissiva ou compatível** com um repositório público (conferir a licença atual antes de adotar).
5. **Código: licença MIT** (decisão do PO). Arquivo `LICENSE` na raiz, criado no Sprint 0. A MIT vale para o código-fonte (`src/`, `tests/`, `desktop/`, configurações), não para `content/`.

## Licença do conteúdo (pendente)
O texto das lições e os dados de `content/` ainda não têm licença definida. Opções comuns, sem recomendação jurídica:
- **Creative Commons**, por exemplo CC BY 4.0 ou CC BY-SA 4.0;
- **todos os direitos reservados**.

Enquanto não houver decisão, vale o padrão: **todos os direitos reservados** para `content/`. O `README.md` deve dizer isso explicitamente, para não parecer que a MIT cobre o conteúdo.

## Consequências
- (+) Portfólio visível e histórico de engenharia aberto; o código pode ser reutilizado.
- (−) Duas situações de licença no mesmo repositório (código MIT, conteúdo reservado) até a pendência ser resolvida; o `README.md` precisa deixar isso claro.
- (−) Atenção contínua a direitos autorais no conteúdo e nos arquivos de teste.
- (−) Qualquer informação pessoal colocada nos documentos fica pública; manter os documentos sem dados pessoais. O `LICENSE` da MIT leva o nome do titular dos direitos, que fica público.
