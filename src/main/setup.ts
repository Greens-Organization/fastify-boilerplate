import { env, isLocal } from '@/core/env'
import { CONSTANTS } from '@/infra/common/constants'
import { setupTimezone } from '@/infra/common/timezone'
import { log } from '@/infra/observability/log/logger'

export const setup = {
  timezone: () => {
    setupTimezone()
  },
  logInfo: () => {
    log.info(
      `REST API endpoint is http://${isLocal ? 'localhost' : env.HOST}:${env.PORT}${CONSTANTS.API_REST_V1}`
    )

    log.info(
      `Verify the health route at http://localhost:${env.PORT}${CONSTANTS.API_HEALTH_ENDPOINT}`
    )
  }
}
