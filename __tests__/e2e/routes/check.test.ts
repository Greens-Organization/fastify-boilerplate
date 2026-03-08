import { afterAll, describe, expect, it, vi } from 'vitest'
import { createTestApp } from '../helpers/build-app'

describe('POST /api/v1/check/http', () => {
  const app = createTestApp()

  afterAll(async () => {
    await app.close()
  })

  it('should return 200 with success status for reachable URL', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('ok', { status: 200 }))

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/check/http',
      payload: { url: 'https://example.com' }
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.status).toBe('success')
    expect(body.responseTime).toBeTypeOf('number')
    expect(body.id).toMatch(/^check_/)

    fetchSpy.mockRestore()
  })

  it('should return 200 with failed status for unreachable URL', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('Network error'))

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/check/http',
      payload: { url: 'https://unreachable.invalid' }
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().status).toBe('failed')

    fetchSpy.mockRestore()
  })

  it('should default method to GET when not specified', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('ok'))

    await app.inject({
      method: 'POST',
      url: '/api/v1/check/http',
      payload: { url: 'https://example.com' }
    })

    expect(fetchSpy).toHaveBeenCalledWith('https://example.com', {
      method: 'GET'
    })

    fetchSpy.mockRestore()
  })

  it('should use specified HTTP method', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('ok'))

    await app.inject({
      method: 'POST',
      url: '/api/v1/check/http',
      payload: { url: 'https://example.com', method: 'POST' }
    })

    expect(fetchSpy).toHaveBeenCalledWith('https://example.com', {
      method: 'POST'
    })

    fetchSpy.mockRestore()
  })

  it('should return 400 for invalid URL', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/check/http',
      payload: { url: 'not-a-url' }
    })

    expect(response.statusCode).toBe(400)
  })
})
