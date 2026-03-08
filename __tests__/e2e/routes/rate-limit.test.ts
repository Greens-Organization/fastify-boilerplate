import { afterAll, describe, expect, it } from 'vitest'
import { createTestApp } from '../helpers/build-app'

describe('Rate Limiting', () => {
  const app = createTestApp()

  afterAll(async () => {
    await app.close()
  })

  it('should return rate limit headers on response', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/status'
    })

    expect(response.statusCode).toBe(200)
    expect(response.headers['x-ratelimit-limit']).toBe('100')
    expect(response.headers['x-ratelimit-remaining']).toBeDefined()
    expect(response.headers['x-ratelimit-reset']).toBeDefined()
  })

  it('should return 429 when rate limit is exceeded', async () => {
    const limitedApp = createTestApp({ rateLimitMax: 2 })

    const first = await limitedApp.inject({
      method: 'GET',
      url: '/api/status'
    })
    expect(first.statusCode).toBe(200)

    const second = await limitedApp.inject({
      method: 'GET',
      url: '/api/status'
    })
    expect(second.statusCode).toBe(200)

    const third = await limitedApp.inject({
      method: 'GET',
      url: '/api/status'
    })
    expect(third.statusCode).toBe(429)

    const body = third.json()
    expect(body.code).toBe('ERROR')
    expect(body.message).toBeDefined()
    expect(body.requestId).toBeDefined()
    expect(third.headers['retry-after']).toBeDefined()

    await limitedApp.close()
  })
})
