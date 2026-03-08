import { buildApp } from '@/main/app'

interface TestAppOptions {
  rateLimitMax?: number
}

/**
 * Creates a Fastify app instance for testing.
 * Call `app.close()` in afterAll/afterEach to clean up.
 */
export function createTestApp(options?: TestAppOptions) {
  const app = buildApp(options)
  return app
}
