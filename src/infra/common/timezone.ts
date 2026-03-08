import { env } from '@/core/env'
import { log } from '@/infra/observability/log/logger'

/**
 * Configura timezone do processo usando TZ do env
 */
export function setupTimezone(): void {
  process.env.TZ = env.TZ
  log.info(`Timezone set to ${env.TZ}`)
}
