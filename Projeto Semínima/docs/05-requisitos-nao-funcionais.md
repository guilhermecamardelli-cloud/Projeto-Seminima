# 05 — Requisitos Não Funcionais (RNF)

Cada RNF tem uma meta verificável. Os RNFs justificam decisões de arquitetura.

| ID | Categoria | Requisito | Meta / verificação |
|---|---|---|---|
| RNF-01 | Corretude | A teoria musical gerada deve estar correta | Núcleo com testes unitários; cobertura ≥ 90% em `src/core/` |
| RNF-02 | Desempenho | Carregamento inicial rápido | Interativo em < 3 s em 4G médio (medir com Lighthouse) |
| RNF-03 | Latência de áudio | Som sem atraso perceptível ao clicar numa nota | < 100 ms do clique ao som no desktop; medir no celular (SP-02) |
| RNF-04 | Precisão rítmica | Metrônomo estável | Agendamento pelo relógio do `AudioContext`, não por `setTimeout` |
| RNF-05 | Offline | Funcionar sem internet após o primeiro acesso | PWA com service worker; testar em modo avião |
| RNF-06 | Portabilidade | Rodar em Chrome, Safari, Firefox e Edge atuais (web); celular e computador; e como app desktop em macOS e Windows | Teste manual por release |
| RNF-15 | Paridade web/desktop | Mesma interface, regras e dados nos dois alvos; diferenças só em recursos de plataforma, com degradação elegante na web | Mesma suíte de testes nos dois alvos; checklist de fumaça no desktop por release |
| RNF-16 | Segurança do desktop | O shell desktop não expõe o sistema à interface além do necessário | Isolamento de contexto, sem integração direta com Node na interface, API mínima exposta pela camada `platform/`; atualizar dependências do shell |
| RNF-17 | Direitos autorais | Repositório público sem material protegido (tabs, partituras, áudios) | Revisão de PR; ADR-0009 |
| RNF-07 | Responsividade | Layout usável de 360 px até desktop | Braço rolável horizontalmente no celular |
| RNF-08 | Acessibilidade | Navegação por teclado, contraste adequado, não depender só de cor | Auditoria Lighthouse/axe; rótulos de texto além das cores |
| RNF-09 | Manutenibilidade | Adicionar instrumento/afinação/lição sem alterar o núcleo | Verificado por histórias US-202/203 sendo só dados |
| RNF-10 | Testabilidade | Regra musical independente de UI | Regras 1 e 5 do `CLAUDE.md` |
| RNF-11 | Privacidade | Dados do usuário só no dispositivo; microfone só com permissão explícita | Sem backend no MVP; revisar permissões |
| RNF-12 | Internacionalização | Interface em português; notação de notas alternável entre letras e solfejo; estrutura pronta para outros idiomas | Textos fora do código (arquivo de strings) |
| RNF-13 | Portabilidade de dados | Progresso exportável (futuro) | Formato JSON versionado |
| RNF-14 | Observabilidade (leve) | Erros relevantes registrados no console de forma consistente | Convenção de logs em `docs/10-convencoes.md` |

## Restrições
- Sem necessidade de instalar programas para usar (web).
- Sem custos de infraestrutura no MVP (hospedagem estática gratuita).
- Distribuição desktop sem lojas no início; assinatura de código e notarização (macOS) podem ter custo e serão avaliadas no R3 (SP-04), para macOS e Windows.
- Licenças de bibliotecas compatíveis com o uso pretendido (verificar antes de adotar; ver ADR-0005).
- Uma única pessoa desenvolve: priorizar simplicidade e baixo custo de manutenção.
