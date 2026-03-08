import { afterAll, describe, expect, it } from 'vitest'
import { createTestApp } from '../helpers/build-app'

describe('GET /api/status', () => {
  const app = createTestApp()

  afterAll(async () => {
    await app.close()
  })

  it('should return 200 with status ok', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/status'
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ status: 'ok' })
  })
})
