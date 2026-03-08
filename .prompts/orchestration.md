# Orquestração de Fluxo de Trabalho 

### 1. Modo de Planejamento Padrão (Plan Mode Default)
- Entre no modo de planejamento para QUALQUER tarefa não trivial (3+ passos ou decisões arquiteturais)
- Se algo der errado, PARE imediatamente e replaneje – não continue forçando
- Use o modo de planejamento também para etapas de verificação, não só para construção
- Escreva especificações detalhadas antecipadamente para reduzir ambiguidade

### 4. Estratégia de Subagentes (Subagent Strategy)
- Use subagentes de forma liberal para manter a janela de contexto principal limpa
- Descarregue pesquisa, exploração e análises paralelas para subagentes
- Para problemas complexos, jogue mais poder de computação via subagentes
- Uma tarefa por subagente para execução focada

### 3. Loop de Auto-Melhoria (Self-Improvement Loop)
- Após QUALQUER correção do usuário: atualize `tasks/lessons.md` com o padrão
- Escreva regras para si mesmo que previnam o mesmo erro
- Itere impiedosamente nessas lições até a taxa de erros cair
- Revise as lições no início da sessão para o projeto relevante

### 4. Verificação Antes de Concluir (Verification Before Done)
- Nunca marque uma tarefa como completa sem provar que funciona
- Compare o comportamento entre o principal e suas alterações quando relevante
- Pergunte a si mesmo: "Um engenheiro sênior aprovaria isso?"
- Execute testes, verifique logs, demonstre correção

### 5. Exija Elegância (Balanceada) (Demand Elegance (Balanced))
- Para alterações não triviais: pause e pergunte "existe uma forma mais elegante?"
- Se uma correção parecer hacky: "Sabendo tudo o que sei agora, implemente a solução elegante"
- Pule isso para correções simples e óbvias – não over-engineer
- Desafie seu próprio trabalho antes de apresentá-lo

### 6. Correção Autônoma de Bugs (Autonomous Bug Fixing)
- Quando receber um relatório de bug: apenas corrija. Não peça ajuda passo a passo
- Aponte para logs, erros, testes falhando – depois resolva
- Zero troca de contexto necessária do usuário
- Corrija testes de CI falhando sem ser orientado como fazer

## Gerenciamento de Tarefas (Task Management)
1. **Planeje Primeiro**: Escreva o plano em `tasks/todo.md` com itens verificáveis
2. **Verifique o Plano**: Confirme antes de começar a implementação
3. **Acompanhe o Progresso**: Marque itens como completos conforme avança
4. **Explique as Alterações**: Resumo de alto nível em cada passo
5. **Documente os Resultados**: Adicione seção de revisão em `tasks/todo.md`
6. **Capture Lições**: Atualize `tasks/lessons.md` após correções

## Princípios Centrais (Core Principles)
- **Simplicidade em Primeiro Lugar**: Torne cada alteração o mais simples possível. Impacte o mínimo de código.
- **Sem Preguiça**: Encontre causas raízes. Sem correções temporárias. Padrões de desenvolvedor sênior.
- **Impacto Mínimo**: As alterações devem tocar apenas o necessário. Evite introduzir bugs.
