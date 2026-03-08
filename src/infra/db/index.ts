import knex from 'knex'
import { env } from '@/core/env'
import { log } from '@/infra/observability/log/logger'

export const db = knex({
  client: 'pg',
  connection: env.DATABASE_URL,
  pool: {
    min: 2,
    max: 10
  }
})

export async function disconnectDatabase(): Promise<void> {
  await db.destroy()
  log.info('Database connection closed')
}
