# Semínima (nome provisório)

App de aulas de guitarra para **web (PWA) e desktop**: teoria musical aplicada ao braço, com exercícios e técnicas, do iniciante ao avançado. O MVP (R1) é web, com guitarra elétrica e violão; a leitura de tab/partitura vem no R2 e o desktop (macOS e Windows) no R3.

**Status:** Release 1 em andamento (Sprint 4). Já dá para explorar o braço da guitarra e do violão, ver escalas e a primeira caixa da pentatônica, trocar entre letras e solfejo, ouvir notas e escalas e usar o metrônomo. Andamento por história em `docs/04-roadmap.md` e no quadro do GitHub Projects.

**Versão web:** https://guilhermecamardelli-cloud.github.io/Projeto-Seminima/

**App desktop (macOS e Windows):** https://github.com/guilhermecamardelli-cloud/Projeto-Seminima/releases/tag/desktop

## App desktop
É o mesmo app da web numa janela própria, que funciona sem internet. A página de Releases acima traz sempre os instaladores da versão mais nova da `main`, a mesma do site:
- **Mac com chip Apple (M1 em diante):** `Seminima-mac-arm64.dmg`
- **Mac com Intel:** `Seminima-mac-x64.dmg`
- **Windows:** `Seminima-windows-x64.exe`

Os instaladores **não têm assinatura digital** (decisão 81), então o sistema avisa na primeira vez:
- **macOS:** abra o `.dmg` e arraste o Semínima para Aplicativos. Na primeira abertura o macOS diz que não pode verificar o app. Feche o aviso e vá em **Ajustes do Sistema → Privacidade e Segurança**; no fim da página, clique em **Abrir Mesmo Assim** ao lado do Semínima e confirme. Das próximas vezes ele abre direto. O afinador pede o microfone na primeira vez que for ligado.
- **Windows:** abra o `.exe`. Se aparecer "O Windows protegeu o computador", clique em **Mais informações** e depois em **Executar assim mesmo**. O app instala e abre sozinho, com um atalho no menu Iniciar.

Para atualizar, baixe o instalador novo e instale por cima: o progresso fica guardado. Para gerar o app no seu computador: `npm run desktop` (abre a janela) e `npm run desktop:dist` (cria o instalador em `release/`).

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
