import { env, isDevelopment, isLocal } from '@/core/env'
import { log } from '@/infra/observability/log/logger'
import { buildApp } from '@/main/app'
import { createGracefulShutdown } from '@/main/infra/graceful-shutdown'
import { setup } from '@/main/setup'

async function main() {
  try {
    setup.timezone()

    const app = buildApp()

    await app.listen({ port: env.PORT, host: env.HOST })

    if ((isLocal || isDevelopment) && !env.SKIP_GRACEFUL) {
      createGracefulShutdown(app)
    }

    setup.logInfo()
  } catch (e) {
    log.error(e, 'Error during startup')
    process.exit(1)
  }
}

main()
