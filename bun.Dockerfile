# Stage 1: Build — compila binário standalone com Bun runtime embutido
FROM oven/bun:1 AS builder

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY src ./src
COPY tsconfig.json ./

RUN bun build src/server.ts --compile --sourcemap --outfile=api \
  --external=mysql2 \
  --external=sqlite3 \
  --external=better-sqlite3 \
  --external=pg-query-stream \
  --external=mysql \
  --external=tedious \
  --external=oracledb

# Stage 2: Runtime — apenas o binário compilado
# distroless/cc inclui glibc (necessário para o binário do Bun)
FROM gcr.io/distroless/cc-debian12

WORKDIR /app

COPY --from=builder /app/api ./api

EXPOSE 3003

CMD ["./api"]
