import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ZodError, type z } from 'zod'
import { AppError } from '@/core/errors'
import { errorHandler } from '@/main/infra/error-handler'

vi.mock('@/infra/observability/log/logger', () => ({
  log: { error: vi.fn(), warn: vi.fn(), info: vi.fn() }
}))

vi.mock('@/core/env', () => ({
  isLocal: false,
  debug: false
}))

function createMockRequest(overrides = {}) {
  return {
    id: 'test-request-id',
    method: 'GET',
    url: '/test',
    ...overrides
  } as any
}

function createMockReply() {
  const reply = {
    status: vi.fn().mockReturnThis(),
    send: vi.fn().mockReturnThis()
  }
  return reply as any
}

describe('errorHandler', () => {
  let request: ReturnType<typeof createMockRequest>
  let reply: ReturnType<typeof createMockReply>

  beforeEach(() => {
    request = createMockRequest()
    reply = createMockReply()
  })

  it('should handle ZodError with 400 status', () => {
    const zodError = new ZodError([
      {
        code: 'invalid_type',
        expected: 'string',
        received: 'undefined',
        message: 'Required',
        path: ['email']
      } as z.core.$ZodIssue
    ])

    errorHandler(zodError as any, request, reply)

    expect(reply.status).toHaveBeenCalledWith(400)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'BAD_REQUEST',
      message: 'email: Required',
      requestId: 'test-request-id'
    })
  })

  it('should handle AppError with correct status and code', () => {
    const error = new AppError('NOT_FOUND', 'User not found')

    errorHandler(error as any, request, reply)

    expect(reply.status).toHaveBeenCalledWith(404)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'NOT_FOUND',
      message: 'User not found',
      requestId: 'test-request-id'
    })
  })

  it('should handle AppError CONFLICT with 409', () => {
    const error = new AppError('CONFLICT', 'Duplicate email')

    errorHandler(error as any, request, reply)

    expect(reply.status).toHaveBeenCalledWith(409)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'CONFLICT',
      message: 'Duplicate email',
      requestId: 'test-request-id'
    })
  })

  it('should handle Fastify validation errors with 400', () => {
    const error = {
      validation: [{ message: 'Invalid' }],
      message: 'body/email must be string',
      statusCode: 400
    }

    errorHandler(error as any, request, reply)

    expect(reply.status).toHaveBeenCalledWith(400)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'BAD_REQUEST',
      message: 'body/email must be string',
      requestId: 'test-request-id'
    })
  })

  it('should handle 404 errors', () => {
    const error = { statusCode: 404, message: 'Route not found' } as any

    errorHandler(error, request, reply)

    expect(reply.status).toHaveBeenCalledWith(404)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'NOT_FOUND',
      message: 'Route not found',
      requestId: 'test-request-id'
    })
  })

  it('should handle JSON SyntaxError with 400', () => {
    const error = new SyntaxError('Unexpected token in JSON at position 0')

    errorHandler(error as any, request, reply)

    expect(reply.status).toHaveBeenCalledWith(400)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'BAD_REQUEST',
      message: 'Invalid JSON payload provided. Verify the Content-Type header.',
      requestId: 'test-request-id'
    })
  })

  it('should handle generic errors with 500', () => {
    const error = {
      name: 'Error',
      message: 'Something broke',
      stack: 'Error: Something broke\n    at ...'
    } as any

    errorHandler(error, request, reply)

    expect(reply.status).toHaveBeenCalledWith(500)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal Server Error',
      requestId: 'test-request-id'
    })
  })

  it('should use error statusCode when available and < 500', () => {
    const error = {
      name: 'Error',
      message: 'Too many requests',
      statusCode: 429,
      stack: ''
    } as any

    errorHandler(error, request, reply)

    expect(reply.status).toHaveBeenCalledWith(429)
    expect(reply.send).toHaveBeenCalledWith({
      code: 'ERROR',
      message: 'Too many requests',
      requestId: 'test-request-id'
    })
  })

  it('should always include requestId in response', () => {
    const error = new AppError('FORBIDDEN', 'Denied')
    errorHandler(error as any, request, reply)

    const sent = reply.send.mock.calls[0][0]
    expect(sent.requestId).toBe('test-request-id')
  })
})
