# ADR-0009 — Repositório público, uso pessoal e licenciamento

- **Status:** Proposta (falta escolher a licença)
- **Data:** 2026-12-04

## Contexto
O repositório será **público** e o projeto é de **uso pessoal** (sem monetização e sem contas). Um repositório público sem licença continua protegido por direitos autorais: ninguém pode reutilizá-lo legalmente. Além disso, o projeto lida com tablaturas e partituras, que costumam ser protegidas.

## Decisão (parcial)
1. **Não versionar material protegido:** tablaturas, partituras, arquivos Guitar Pro, MusicXML, áudios e imagens de músicas com direitos autorais. Exercícios e lições são **originais** ou de **domínio público**.
2. Arquivos de teste de tab/partitura são criados por nós ou de domínio público.
3. Sem segredos no repositório (chaves, tokens). Dados do usuário não vão para o repositório.
4. Preferir **bibliotecas com licença permissiva ou compatível** com um repositório público (conferir a licença atual antes de adotar).

## Licença (a decidir)
Opções comuns, sem recomendação jurídica:
- **Código:** MIT ou Apache-2.0 (permissivas).
- **Conteúdo das lições:** Creative Commons (por exemplo, CC BY 4.0 ou CC BY-SA 4.0), ou manter todos os direitos reservados.
- Se nada for escolhido, o padrão é "todos os direitos reservados", mesmo com o repositório público.

## Consequências
- (+) Portfólio visível e histórico de engenharia aberto.
- (−) Atenção contínua a direitos autorais no conteúdo e nos arquivos de teste.
- (−) Qualquer informação pessoal colocada nos documentos fica pública; manter os documentos sem dados pessoais.
