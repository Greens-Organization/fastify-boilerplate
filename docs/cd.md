# CD — Entrega Contínua (Docker Images)

O projeto fornece duas imagens Docker otimizadas — uma para Bun e outra para Node.js. Ambas seguem multi-stage build para minimizar o tamanho final.

---

## Sumário

- [1. Visão Geral](#1-visão-geral)
- [2. Imagem Bun — bun.Dockerfile](#2-imagem-bun--bundockerfile)
- [3. Imagem Node — node.Dockerfile](#3-imagem-node--nodedockerfile)
- [4. Build System](#4-build-system)
- [5. Teste Local com Docker Compose](#5-teste-local-com-docker-compose)
- [6. Comandos Rápidos](#6-comandos-rápidos)
- [7. Variáveis de Ambiente](#7-variáveis-de-ambiente)
- [8. Decisões Técnicas](#8-decisões-técnicas)

---

## 1. Visão Geral

| Imagem | Arquivo | Base Final | Tamanho | Estratégia |
|---|---|---|---|---|
| **Bun** | `bun.Dockerfile` | `distroless/cc-debian12` | ~133MB | Binário standalone compilado |
| **Node** | `node.Dockerfile` | `node:22-alpine` | ~192MB | tsc + tsc-alias, 3-stage build |

Ambas as imagens:
- Não contêm código-fonte TypeScript
- Não contêm devDependencies
- Não contêm `.env` (variáveis passadas via environment/secrets)
- Expõem porta `3003` por padrão
- Respondem em `GET /api/status` para health check

---

## 2. Imagem Bun — bun.Dockerfile

### Como funciona

```
┌─────────────────────────────────┐
│ Stage 1: oven/bun:1 (builder)  │
│                                 │
│  bun install --frozen-lockfile  │
│  bun build --compile --outfile  │
│  → gera binário "api" (~105MB) │
└───────────────┬─────────────────┘
                │ COPY api
                ▼
┌─────────────────────────────────┐
│ Stage 2: distroless/cc-debian12 │
│                                 │
│  Apenas o binário compilado     │
│  Sem shell, sem npm, sem nada   │
│  CMD ["./api"]                  │
└─────────────────────────────────┘
```

### O que é `bun build --compile`

O Bun compila todo o código TypeScript + dependências em um **único binário executável** que inclui o runtime Bun embutido. O resultado é um ELF que roda diretamente — sem precisar de `node_modules`, sem runtime externo.

```bash
bun build src/server.ts --compile --outfile=api
# Resultado: ./api (binário ELF x86-64, ~105MB)
```

### Por que distroless

O binário compilado pelo Bun é dynamically linked contra **glibc** — não funciona em Alpine (que usa musl). As opções de base com glibc são:

| Base | Tamanho | Contém |
|---|---|---|
| `debian:bookworm-slim` | ~80MB | Shell, apt, utilitários |
| `gcr.io/distroless/cc-debian12` | ~20MB | Apenas glibc + libstdc++ |
| `gcr.io/distroless/base-debian12` | ~15MB | Sem libstdc++ |

Distroless com `cc` é a menor opção que funciona. Sem shell, sem package manager — a superfície de ataque é mínima.

### Os `--external` no build

Knex tenta resolver drivers de **todos** os bancos suportados (MySQL, SQLite, MSSQL, Oracle) mesmo que só usemos PostgreSQL. O Bun bundler falha ao tentar incluir esses módulos inexistentes. A flag `--external` diz "não tente incluir esse módulo no bundle":

```bash
--external=mysql2 --external=sqlite3 --external=better-sqlite3
--external=pg-query-stream --external=mysql --external=tedious --external=oracledb
```

Esses módulos nunca são executados em runtime — são branches de código morto dentro do Knex.

---

## 3. Imagem Node — node.Dockerfile

### Como funciona

```
┌──────────────────────────────────┐
│ Stage 1: node:22-alpine (builder)│
│                                  │
│  npm ci (todas as deps)          │
│  npm run build:node              │
│  → gera dist/ com JS compilado   │
└───────────────┬──────────────────┘
                │
┌───────────────┼──────────────────┐
│ Stage 2: node:22-alpine (deps)   │
│                                  │
│  npm ci --omit=dev               │
│  → node_modules só de produção   │
└───────────────┬──────────────────┘
                │ COPY node_modules + dist
                ▼
┌──────────────────────────────────┐
│ Stage 3: node:22-alpine (runtime)│
│                                  │
│  Usuário não-root (appuser)      │
│  Apenas dist/ + node_modules     │
│  CMD ["node", "dist/server.js"]  │
└──────────────────────────────────┘
```

### Por que 3 stages

| Stage | O que tem | Por que existe |
|---|---|---|
| **builder** | Todas as deps (dev + prod) + tsc + tsc-alias | Compila TypeScript e resolve path aliases |
| **deps** | Apenas deps de produção | Instala `node_modules` limpo, sem devDependencies |
| **runtime** | dist/ + node_modules prod + package.json | Imagem final mínima |

Se usássemos 2 stages, o `node_modules` do builder teria devDependencies (~200 pacotes extras) desnecessárias em produção.

### Build Node: tsc + tsc-alias

```bash
tsc -p tsconfig.build.json && tsc-alias -p tsconfig.build.json
```

1. **tsc** compila TypeScript → JavaScript em `dist/`
2. **tsc-alias** resolve os path aliases (`@/*` → `./relative/path`) no output

O `tsconfig.build.json` sobrescreve o base para habilitar emit:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "noEmit": false,
    "outDir": "./dist",
    "allowImportingTsExtensions": false,
    "verbatimModuleSyntax": false,
    "module": "ESNext"
  }
}
```

### Usuário não-root

```dockerfile
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser
```

A aplicação roda como `appuser`, não como `root`. Se um atacante explorar a aplicação, não terá permissões de root no container.

---

## 4. Build System

### Scripts disponíveis

```bash
# Build local (sem Docker)
bun run build:bun     # Gera binário ./api
bun run build:node    # Gera dist/ com JS compilado

# Iniciar versão compilada (Node)
bun run start         # node dist/server.js

# Build Docker
bun run docker:build:bun    # docker build -f bun.Dockerfile
bun run docker:build:node   # docker build -f node.Dockerfile

# Teste com Docker Compose (Bun + Node + PostgreSQL)
bun run docker:test
```

### Desenvolvimento local

```bash
bun run dev:bun      # Bun com hot reload
bun run dev:node     # Node com tsx (executa TS diretamente)
```

---

## 5. Teste Local com Docker Compose

O `docker/docker-compose.build.yml` sobe ambas as imagens + PostgreSQL para validação lado a lado.

### Subir tudo

```bash
bun run docker:test
# Ou diretamente:
docker compose -f docker/docker-compose.build.yml up --build
```

Isso inicia:

| Serviço | Container | Porta | Descrição |
|---|---|---|---|
| `pg` | `fastify-boilerplate-build-pg` | 5432 | PostgreSQL 18.1 |
| `api-bun` | `fastify-boilerplate-bun` | **3003** | API (imagem Bun) |
| `api-node` | `fastify-boilerplate-node` | **3004** | API (imagem Node) |

### Validar que ambas estão funcionando

Após o compose subir, teste os health checks:

```bash
# Bun (porta 3003)
curl http://localhost:3003/api/status
# Esperado: {"status":"ok"}

# Node (porta 3004)
curl http://localhost:3004/api/status
# Esperado: {"status":"ok"}
```

### Comparar respostas

Para validar que ambos os runtimes retornam o mesmo resultado:

```bash
# Lista de usuários (ambos devem retornar o mesmo JSON)
diff <(curl -s http://localhost:3003/api/v1/user | jq .) \
     <(curl -s http://localhost:3004/api/v1/user | jq .)
```

Se o `diff` não retornar nada, as respostas são idênticas.

### Derrubar tudo

```bash
docker compose -f docker/docker-compose.build.yml down
# Com remoção de volumes (limpa dados do PG):
docker compose -f docker/docker-compose.build.yml down -v
```

### Rebuild após mudanças

```bash
docker compose -f docker/docker-compose.build.yml up --build
# O --build força reconstrução das imagens
```

---

## 6. Comandos Rápidos

```bash
# Build das imagens
bun run docker:build:bun
bun run docker:build:node

# Verificar tamanho das imagens
docker images fastify-boilerplate

# Testar lado a lado com PG
bun run docker:test

# Rodar imagem individual (sem compose)
docker run -e DATABASE_URL=postgres://... -p 3003:3003 fastify-boilerplate:bun
docker run -e DATABASE_URL=postgres://... -p 3003:3003 fastify-boilerplate:node

# Inspecionar imagem (ver layers, tamanho)
docker history fastify-boilerplate:bun
docker history fastify-boilerplate:node

# Limpar imagens locais
docker rmi fastify-boilerplate:bun fastify-boilerplate:node
```

---

## 7. Variáveis de Ambiente

As imagens Docker **não** contêm arquivo `.env`. Todas as variáveis são passadas via `environment` no compose ou via `-e` no `docker run`.

| Variável | Default | Descrição |
|---|---|---|
| `NODE_ENV` | `development` | Ambiente (`production`, `development`, `test`, `local`) |
| `HOST` | `0.0.0.0` | Host de bind do servidor |
| `PORT` | `3003` | Porta HTTP |
| `DATABASE_URL` | - | Connection string PostgreSQL |
| `TZ` | `America/Sao_Paulo` | Timezone IANA |
| `DEBUG` | `false` | Habilita logs de debug |
| `FILE_LOG` | `false` | Grava logs em arquivo |
| `SHOW_ROUTES` | `false` | Lista rotas registradas no startup |

**Em produção**, passe via secrets do orquestrador (Kubernetes secrets, Docker Swarm secrets, AWS ECS task definition, etc.) — nunca hardcoded no compose.

---

## 8. Decisões Técnicas

### Por que dois Dockerfiles e não um parametrizado?

Um Dockerfile com `ARG RUNTIME=bun` e condicionais (`if/else` em shell) funciona, mas:
- Dificulta leitura e manutenção
- As estratégias de build são fundamentalmente diferentes (binário compilado vs tsc + node_modules)
- Dois arquivos simples > um arquivo complexo

### Por que não Alpine para Bun?

O binário gerado por `bun build --compile` é linkado contra **glibc**. Alpine usa **musl libc** — o binário simplesmente não executa. As alternativas com glibc são Debian-based, e distroless é a menor delas.

### Por que Alpine para Node?

Node.js tem builds oficiais para Alpine/musl. O runtime funciona perfeitamente, e Alpine é significativamente menor que Debian (~50MB vs ~120MB de base).

### Por que não distroless para Node?

Poderia usar `gcr.io/distroless/nodejs22-debian12`, mas:
- Não tem shell para debugging emergencial
- Alpine com Node já é suficientemente pequeno (~192MB final)
- A equipe pode precisar de `sh` para troubleshooting em produção

### Por que `npm ci` e não `bun install` no node.Dockerfile?

O Dockerfile Node simula o ambiente real de quem usa Node.js. Usar `bun install` no build de uma imagem Node seria inconsistente — o `package-lock.json` é o lock file do npm, e `npm ci` é o comando determinístico que garante reprodutibilidade.

### Por que os `--external` do Knex?

Knex é um query builder multi-banco. O código fonte dele faz `require('mysql2')`, `require('sqlite3')`, etc. em branches condicionais. Em runtime normal (Node/Bun) isso nunca executa se você só usa PostgreSQL. Mas o bundler do Bun tenta resolver **todos** os `require` estaticamente — e falha ao não encontrar drivers que nunca instalamos. `--external` diz ao bundler "ignore esse import, será resolvido em runtime" (e em runtime, nunca é chamado).

### Por que não incluir `.env` na imagem?

Segurança. O `.env` contém credenciais (DATABASE_URL, AUTH_SECRET, etc.). Se incluído na imagem:
- Qualquer pessoa com acesso à imagem tem as credenciais
- Imagens publicadas em registries expõem segredos
- Impossível rotacionar credenciais sem rebuild

Variáveis de ambiente são passadas em runtime, externamente.
