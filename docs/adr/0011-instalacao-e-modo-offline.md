# ADR-0011 — Instalação e modo offline com vite-plugin-pwa

- **Status:** Aceita
- **Data:** 2026-12-12
- **Relacionada:** ADR-0001 (PWA), ADR-0010 (GitHub Pages), RNF-05 (offline)

## Contexto
A US-1001 pede um app instalável que funcione sem internet depois do primeiro acesso. Isso exige um *manifest* (nome, ícones, endereço de início) e um *service worker*, que guarda os arquivos do app no aparelho. O app é estático e o `content/` vai junto no pacote JavaScript, então basta guardar os arquivos do build. O ponto delicado é a troca de versão: um erro ali deixa o aparelho preso numa versão antiga.

## Alternativas
1. **`vite-plugin-pwa` (Workbox).** Gera o service worker e a lista de arquivos a cada build, com a troca de versão já resolvida. É mais uma dependência de desenvolvimento.
2. **Service worker escrito no projeto.** Sem dependência e bom para aprender, mas a lista de arquivos, a limpeza do cache, a troca de versão e os testes ficam por nossa conta.

## Decisão
Usar o **`vite-plugin-pwa`**, com o service worker gerado no build (decisão 48). O manifest vem de `src/config/web-manifest.ts`, com o nome da configuração central e os caminhos a partir do `base`.

**Troca de versão (decisão 50):** o app abre sempre com a versão guardada e baixa a nova por trás. A nova aparece **na abertura seguinte**, sem aviso e sem recarregar a página no meio de uma lição.

## Consequências
- (+) Abre rápido e funciona em modo avião, com letras, lições, exercícios e som (o som é gerado no aparelho, ADR-0006).
- (+) O registro do service worker é um script do build, fora de `src/`. O app não sabe que ele existe, e o build do desktop (R3) pode deixá-lo de fora.
- (−) Na primeira abertura depois de uma publicação, o usuário ainda vê a versão anterior. Os roteiros de teste no celular precisam dizer "abra duas vezes".
- (−) `skipWaiting` e `clientsClaim` ficam escritos na configuração: o plugin só os liga sozinho em um dos modos de registro. Sem eles, a versão nova espera todas as abas fecharem. Ao atualizar o plugin, repetir o teste de troca de versão (`docs/09-plano-testes.md`).
- (−) Na data desta decisão, `npm audit` aponta 4 avisos moderados no `glob` usado pelo `workbox-build`. Ele só roda no build, com padrões escritos por nós, e não vai para o site. Rever quando sair uma versão corrigida.
- (−) **No iPhone, o app instalado e o Safari guardam o progresso separados** (teste do PO em 2026-12-13). O app instalado tem a sequência e os pontos, e o Safari, onde o PO não estudou, continua do zero. Quem estudar pelos dois verá dois progressos. Juntar ou passar de um para o outro depende de exportar e importar (US-903, R5).
- No mesmo teste, a versão nova apareceu na segunda abertura, como previsto.
- As letras de alfabetos que o app não usa (cirílico, grego, vietnamita) ficam fora do cache.
