# CI — Integração Contínua

Pipeline de integração contínua via GitHub Actions. Todo push e pull request passa por validação automática antes de chegar na main.

---

## Sumário

- [1. Como Funciona](#1-como-funciona)
- [2. Pipeline — Etapa por Etapa](#2-pipeline--etapa-por-etapa)
- [3. Quando o CI Roda](#3-quando-o-ci-roda)
- [4. O que Cada Falha Significa](#4-o-que-cada-falha-significa)
- [5. Rodando Localmente](#5-rodando-localmente)
- [6. Decisões Técnicas](#6-decisões-técnicas)

---

## 1. Como Funciona

O GitHub Actions detecta automaticamente o arquivo `.github/workflows/ci.yml` no repositório. A cada `git push` (em qualquer branch) ou abertura de pull request para `main`, o pipeline executa **sequencialmente** — se uma etapa falha, as seguintes não rodam.

```
Push / PR
  │
  ├─ Checkout do código
  ├─ Setup Bun + install
  │
  ├─ 1. Biome (lint + format)     ── falhou? → PARA
  ├─ 2. tsc --noEmit (tipos)      ── falhou? → PARA
  ├─ 3. bun audit (deps)          ── falhou? → PARA
  ├─ 4. Semgrep (SAST)            ── falhou? → PARA
  └─ 5. Vitest (testes)           ── falhou? → PARA
                                       │
                                       ✓ Tudo verde
```

O pipeline completo leva cerca de **30-40 segundos** (sem cache) — rápido o suficiente para rodar em cada commit sem atrasar o fluxo de trabalho.

---

## 2. Pipeline — Etapa por Etapa

### 2.1 Biome (lint + format)

```bash
bunx biome check ./src ./__tests__
```

**O que faz:** Verifica estilo de código e regras de lint em todos os arquivos de `src/` e `__tests__/`. Roda no modo **check** (apenas verifica, não corrige). Se o código não está formatado conforme o `biome.json`, a etapa falha.

**Por que é a primeira:** É a verificação mais rápida (~50ms). Se o dev esqueceu de formatar, descobre em segundos — sem gastar tempo com type check ou testes.

**Como corrigir localmente:**
```bash
bun run lint  # biome check --write (corrige automaticamente)
```

**Equivalente no mundo Rails:** RuboCop (linter + formatter).

### 2.2 Type Check (tsc)

```bash
bunx tsc --noEmit
```

**O que faz:** Verifica tipos TypeScript sem compilar — o `--noEmit` garante que nenhum arquivo `.js` é gerado. Usa as regras do `tsconfig.json` (que tem `strict: true`).

**Por que existe:** TypeScript com `strict: true` pega erros que testes não pegam — tipos incompatíveis, propriedades faltando, imports quebrados. É uma rede de segurança complementar aos testes.

**Exemplos do que pega:**
- `any` implícito onde deveria ter tipo definido
- Propriedade acessada em objeto que pode ser `null`
- Import de módulo que não existe
- Argumento de tipo errado em chamada de função

**Como corrigir:** Corrija os erros de tipo que o `tsc` apontar no output. Não há flag `--fix` — requer correção manual.

### 2.3 Audit de Dependências

```bash
bun audit
```

**O que faz:** Consulta bases de vulnerabilidades conhecidas (CVEs) para todas as dependências listadas no `bun.lock`. Retorna exit code 1 se encontrar vulnerabilidades.

**Por que importa:** Uma dependência com vulnerabilidade conhecida é um risco de segurança em produção. O audit garante que nenhuma lib comprometida entra no deploy sem revisão.

**Quando falha:**
- Uma dependência direta ou transitiva tem CVE registrado
- A solução geralmente é atualizar a versão: `bun update <pacote>`
- Se não há fix disponível, avalie com o time se o risco é aceitável

**Equivalente no mundo Rails:** `bundler-audit`.

### 2.4 SAST — Semgrep

```bash
pip install semgrep --quiet
semgrep ci --config p/javascript --config p/typescript --config p/nodejs --error
```

**O que faz:** Análise estática de segurança (SAST — Static Application Security Testing). Varre o código fonte procurando padrões de vulnerabilidade conhecidos.

**Rulesets utilizados:**
| Ruleset | O que procura |
|---|---|
| `p/javascript` | Vulnerabilidades gerais em JS (eval, prototype pollution, etc.) |
| `p/typescript` | Padrões inseguros específicos de TS |
| `p/nodejs` | SQL injection, path traversal, command injection, SSRF em Node.js |

**Por que `semgrep ci`:** É o comando otimizado para pipelines — gera saída SARIF (compatível com GitHub Code Scanning), suporta baseline (ignora findings antigos em PRs), e integra com o dashboard Semgrep se configurado.

**Por que `--error`:** Faz o step falhar se encontrar vulnerabilidades. Sem essa flag, o Semgrep apenas reporta mas não bloqueia o pipeline.

**Por que precisa de Python:** Semgrep é escrito em OCaml mas distribuído via PyPI. O `setup-python` + `pip install` é a forma mais simples de instalar sem container separado.

**Exemplos do que pega:**
- `eval()` com input do usuário
- SQL injection via concatenação de strings
- Path traversal em leitura de arquivos
- Redirect aberto (open redirect)
- Secrets hardcoded no código

**Equivalente no mundo Rails:** Brakeman.

**Como corrigir:** O output do Semgrep mostra o arquivo, linha, e uma descrição da vulnerabilidade com link para documentação. Corrija o padrão inseguro apontado.

### 2.5 Testes (Vitest)

```bash
bun run test
```

**O que faz:** Executa toda a suíte de testes — 73 testes (unitários + E2E). Roda com Vitest em modo single-run (sem watch).

**Por que é a última etapa:** Testes são a validação mais pesada (~10s). Se o código nem compila ou tem vulnerabilidades, não faz sentido gastar tempo rodando testes.

**Quando falha:**
- Um ou mais testes falharam — o output mostra exatamente qual teste, qual asserção, e o diff entre esperado e recebido
- Revise o output, corrija o código (ou o teste se a mudança foi intencional), e faça push novamente

> Para uma documentação completa sobre a suíte de testes, veja [docs/testing.md](./testing.md).

---

## 3. Quando o CI Roda

| Evento | Branches | Quando |
|---|---|---|
| `push` | Todas (`**`) | A cada commit pushado para qualquer branch |
| `pull_request` | `main` | Quando um PR é aberto, atualizado, ou reaberto para main |

**Timeout:** 10 minutos. Se o pipeline demorar mais que isso, é cancelado automaticamente — indica algo travado ou muito lento.

---

## 4. O que Cada Falha Significa

| Step que falhou | Causa provável | Ação |
|---|---|---|
| **Biome** | Código não formatado ou regra de lint violada | `bun run lint` para corrigir |
| **Type Check** | Erro de tipo TypeScript | Leia o output do `tsc` e corrija |
| **Audit** | Dependência com vulnerabilidade conhecida | `bun update <pacote>` ou avalie o risco |
| **Semgrep** | Padrão de código inseguro detectado | Corrija a vulnerabilidade apontada |
| **Tests** | Teste falhando | Leia o diff do teste e corrija código ou teste |

**Regra geral:** nunca faça merge de PR com CI vermelho. Se um step falhou, corrija e faça push novamente.

---

## 5. Rodando Localmente

Antes de fazer push, rode as mesmas verificações que o CI executa:

```bash
# 1. Lint + format (com correção automática)
bun run lint

# 2. Type check
bunx tsc --noEmit

# 3. Audit
bun audit

# 4. Testes
bun run test

# 5. Semgrep (opcional — requer Python)
pip install semgrep
semgrep ci --config p/javascript --config p/typescript --config p/nodejs --error
```

**Atalho — rodar tudo em sequência:**
```bash
bun run lint && bunx tsc --noEmit && bun audit && bun run test
```

> O Semgrep é opcional localmente porque requer Python instalado. No CI ele roda automaticamente.

---

## 6. Decisões Técnicas

### Por que um job só (e não vários em paralelo)?

Simplicidade. Um job sequencial com fail-fast é mais fácil de entender, debugar, e manter. Se o Biome falha em 50ms, não faz sentido ter um job de testes rodando em paralelo por 10s para também falhar.

Se o projeto crescer e o pipeline ficar lento (>2-3 minutos), aí sim faz sentido separar em jobs paralelos. Por enquanto, ~30s é aceitável.

### Por que Bun e não Node no CI?

O projeto é dual runtime (Bun + Node), mas o CI usa Bun porque:
- `bun install` é significativamente mais rápido que `npm install`
- `bun audit` é o audit que queremos validar
- `bun run test` executa Vitest da mesma forma que o dev roda localmente

Se precisar validar compatibilidade com Node, um segundo workflow pode ser adicionado no futuro.

### Por que Semgrep e não ESLint security plugins?

Semgrep é uma ferramenta dedicada de SAST com milhares de regras específicas de segurança mantidas por pesquisadores. ESLint com plugins de segurança (ex: `eslint-plugin-security`) cobre um subconjunto muito menor e com menos profundidade.

O Biome já cuida de lint/style — o Semgrep complementa com análise de segurança.

### Por que `semgrep ci` e não `semgrep scan`?

`semgrep ci` é otimizado para pipelines:
- Gera saída SARIF (compatível com GitHub Code Scanning)
- Suporta baseline em PRs (mostra apenas findings novos, não os antigos)
- Integra com o dashboard Semgrep se configurar `SEMGREP_APP_TOKEN`
- Melhor output para ambientes CI (sem interatividade)

### Por que `--frozen-lockfile` no install?

Garante que o CI instala **exatamente** as mesmas versões que o dev testou localmente. Se o `bun.lock` estiver desatualizado em relação ao `package.json`, o install falha ao invés de silenciosamente atualizar dependências.

### Por que `push` em todas as branches?

Para que o dev descubra problemas **antes** de abrir o PR — não depois. Se você faz push para uma feature branch e o CI falha, você corrige ali mesmo. Quando o PR for aberto, o CI já está verde.
