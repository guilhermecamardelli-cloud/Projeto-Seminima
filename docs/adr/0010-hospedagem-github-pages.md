# ADR-0010 — Hospedagem da versão web no GitHub Pages

- **Status:** Aceita
- **Data:** 2026-12-04
- **Relacionada:** ADR-0001 (PWA), ADR-0009 (repositório público)

## Contexto
A versão web é uma PWA estática, sem backend (ADR-0001), e o MVP não pode ter custo de infraestrutura (restrições em `05-requisitos-nao-funcionais.md`). O repositório é público e fica no GitHub (ADR-0009), onde também ficam o CI e o GitHub Projects. A US-1002 pede deploy automático a cada merge na `main`.

## Alternativas
1. **GitHub Pages.** Gratuito para repositório público, HTTPS incluído, deploy por GitHub Actions no mesmo lugar do código e do CI. Não tem reescrita de rotas e publica num subcaminho com o nome do repositório quando não há domínio próprio.
2. **Vercel.** Gratuito no plano pessoal, prévias por PR e reescrita de rotas. Mais um serviço e mais uma conta para manter.
3. **Netlify.** Parecido com a Vercel; mesmas vantagens e o mesmo custo de mais um serviço.

## Decisão
Publicar a versão web no **GitHub Pages**, com deploy feito por um workflow do GitHub Actions a cada merge na `main`, depois de tipos, lint e testes passarem.

## Consequências
- (+) Tudo em um só lugar: código, CI, quadro e hospedagem. Sem custo e sem conta extra.
- (+) HTTPS por padrão, que o service worker da PWA exige.
- (−) O site fica num subcaminho com o nome do repositório (`/Projeto-Seminima/`, em `https://guilhermecamardelli-cloud.github.io/Projeto-Seminima/`): o `base` do Vite, o `start_url`/`scope` do manifest e o escopo do service worker precisam considerar isso. O workflow passa o subcaminho ao build pela variável `BASE_PATH`, lida do `actions/configure-pages`; localmente o `base` é `/`. Se o repositório mudar de nome, o subcaminho acompanha sem mudar código.
- (−) Sem reescrita de rotas: o roteamento da interface precisa funcionar sem ela (rotas por hash ou o fallback `404.html`). A escolha é feita quando o roteamento for criado e, se for relevante, vira ADR.
- (−) Sem prévia automática por PR; o teste manual de um PR é feito localmente (`vite preview`).
- Trocar de hospedagem depois é barato: o build é estático e só o workflow de deploy muda.
