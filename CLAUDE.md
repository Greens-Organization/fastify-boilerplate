# CLAUDE.md — Fastify Boilerplate

## Visão Geral

Boilerplate Fastify moderno com foco em **Developer Experience (DX)**, compatível com **Bun** e **Node.js** (versões LTS modernas).

---

## Motivação

Base funcional para atualização e migração de lógicas e frameworks legados para uma stack moderna e sólida. O foco é em algo fácil de modularizar, atualizar e modificar — servindo como ponto de partida para qualquer API nova ou reescrita de serviços existentes.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Fastify |
| Linguagem | TypeScript |
| Runtime | Bun / Node.js (moderno) |
| Validação | Zod |
| Query Builder | Knex |
| Banco de Dados | PostgreSQL |
| Testes | Vitest |
| HTTP Client | Ky (fetch nativo por baixo) |
| Lint / Formatter | Biome |
| Logs | Pino (embutido no Fastify) |
| Monitoramento | SigNoz + OpenTelemetry |
| CI | GitHub Actions (Biome + tsc + bun audit + Semgrep + Vitest) |
| CD | Docker (bun.Dockerfile + node.Dockerfile) |
| SAST | Semgrep CE (p/javascript, p/typescript, p/nodejs) |

> **Regra de dependências:** manter o mínimo necessário. Qualquer nova dependência deve ser auditada e aprovada pelo time antes de entrar no projeto.

---

## Arquitetura

Mistura pragmática de **Clean Architecture + KISS + Clean Code + SOLID**. Sem DDD. O foco é em camadas bem definidas que qualquer pessoa do time consiga entender, manter e evoluir.

### Fluxo padrão de uma requisição

```
Client → HTTP → Route (Fastify) → Controller → Service → Repository → DB
```

### Estrutura de camadas

- **Routes** — apenas mapeamento de endpoints e validação de schema (Zod)
- **Controllers** — orquestração: recebe request, chama service, devolve response
- **Services** — lógica de negócio. Nada de acesso direto ao banco aqui
- **Repositories** — toda e qualquer interação com o banco via Knex. Retornam dados puros (sem Either/AppError — a camada de erro fica no Service). Migrations e seeds são gerenciados via Knex CLI (`src/infra/db/`). Quando necessário, use `knex.raw()` para queries que exigem SQL puro
- **Jobs** — tarefas assíncronas, rotinas, geração de relatórios, processamentos agendados
- **Helpers / Utils** — funções reutilizáveis. Se está duplicando código, vai pra cá
- **Infra** — configurações de banco, servidor, providers externos

---

## Princípios que guiam o projeto

### Either para tratamento de erros
Erros são retornados como valores, não lançados como exceções. Use o padrão `Either<Error, Success>` para tornar os fluxos de erro explícitos e previsíveis.

### Dependency Injection (DI Manual)
Dependências são injetadas manualmente via factory functions — sem container automático (Awilix, etc.). O wiring é explícito, 100% type-safe e cada domínio monta suas próprias dependências. Facilita testes, troca de implementações e desacoplamento entre camadas.

### Observabilidade
- **Logs:** Pino (já integrado ao Fastify). Logs estruturados em JSON em todas as camadas relevantes. Nenhum `console.log` em produção
- **Rastreamento:** OpenTelemetry para instrumentação. SigNoz como backend de observabilidade (traces, métricas, logs centralizados)
- **Health check** exposto desde o início (`/api/status`)
- Contexto suficiente em cada log/trace para debugar em produção sem precisar reproduzir o erro

### Testes
- Framework: **Vitest** (compatível com Bun e Node)
- Foco em **edge cases** e comportamentos críticos de negócio
- Cada camada testada de forma isolada (mocks nas bordas)
- Testes de integração para os fluxos principais

### Segurança
- Proteção contra **XSS** e **CSRF** nas rotas expostas
- Criptografia de ponta a ponta onde dados sensíveis trafegam
- Validação de entrada sempre via **Zod** — nada chega ao service sem estar validado
- Headers de segurança configurados no Fastify (`@fastify/helmet`)
- **Rate limiting** via `@fastify/rate-limit`. Toda rota pública deve ter limite configurado. Rotas sensíveis (auth, reset de senha, etc.) com limites mais restritivos. Configuração centralizada com possibilidade de override por rota

### Extreme Programming (XP)
O time é grande. Práticas de XP não são opcionais:
- Code review em tudo
- Testes antes ou junto com a implementação
- Integração contínua (CI) rodando a cada push
- Refactoring contínuo — não acumular dívida técnica

### Convenção de Commits
Adotamos **Conventional Commits**. Commits sem contexto real serão rejeitados.

Formato obrigatório:
```
<tipo>(escopo opcional): descrição objetiva do que foi feito
```

Tipos válidos: `feat`, `fix`, `chore`, `refactor`, `test`, `docs`, `perf`, `ci`

**Exemplos válidos:**
```
feat(auth): adiciona middleware de validação de JWT
fix(repository): corrige query de busca de vendedor por CPF
refactor(service): extrai lógica de cálculo de comissão para helper
```

**Exemplos inválidos — serão bloqueados:**
```
fix: vai neymar
fix: pai nosso
feat: ajustes
chore: coisas
```

> A descrição deve deixar claro **o que** foi feito e **onde**. Se não dá pra entender sem abrir o diff, o commit está errado.

### Gitflow
- Branches protegidas: `main` (produção) e `develop` (integração), ambas via PR
- Branches de trabalho: `feature/*`, `fix/*`, `hotfix/*`, `chore/*`
- Features e fixes abrem PR para `develop`
- Hotfixes abrem PR para `main` **e** `develop`

### Git Hooks (Husky — guard local)
- **pre-commit** → `lint-staged` (Biome nos arquivos staged) + `tsc --noEmit`
- **commit-msg** → `commitlint` (valida Conventional Commits)
- **pre-push** → `vitest` (roda toda a suíte de testes)

### CI/CD
- **CI (guard remoto):** GitHub Actions (`.github/workflows/ci.yml`). Pipeline sequencial: Biome → tsc --noEmit → bun audit → Semgrep SAST → Vitest. Roda a cada push em qualquer branch e em PRs para main
- **CD:** Duas imagens Docker otimizadas:
  - `bun.Dockerfile` — binário standalone via `bun build --compile` + distroless (~133MB)
  - `node.Dockerfile` — tsc + tsc-alias, 3-stage multi-stage build, Alpine, user não-root (~192MB)
- **SAST:** Semgrep CE com rulesets `p/javascript`, `p/typescript`, `p/nodejs`. Roda no CI via pip (sem action deprecated)
- Variáveis de ambiente **nunca** vão na imagem Docker — passadas via environment/secrets em runtime
- A aplicação deve funcionar corretamente fora do container (desenvolvimento local)

---

## Regras gerais

1. **TypeScript estrito** — `strict: true` no `tsconfig.json`, sem `any` sem justificativa
2. **Sem lógica no Controller** — controller orquestra, service decide
3. **Sem acesso ao banco fora do Repository** — sem exceção
4. **Erros tratados com Either** — não use `throw` para fluxos de negócio
5. **Validação na borda** — Zod valida antes de entrar no controller
6. **Dependências auditadas** — nenhuma lib entra sem revisão do time
7. **Logs estruturados** — nada de `console.log` em produção
8. **Compatibilidade dual runtime** — qualquer código novo deve rodar em Bun e Node sem adaptação

---

## O que ainda precisa ser definido com o time

- [x] Padrão de versionamento de API — `/api/v1/` via prefix
- [x] Ambiente de CI/CD — GitHub Actions
- [ ] Estratégia de autenticação (JWT, API Key, OAuth?)
- [x] Convenção de nomenclatura de branches — Gitflow (`main`, `develop`, `feature/*`, `fix/*`, `hotfix/*`, `chore/*`)

---

## Documentação

| Documento | Caminho | Conteúdo |
|---|---|---|
| Testes | `docs/testing.md` | Filosofia, padrões de mock, edge cases, guia para novos testes |
| CI | `docs/ci.md` | Pipeline GitHub Actions, cada etapa, como rodar localmente |
| CD | `docs/cd.md` | Dockerfiles, build system, teste local com compose |
