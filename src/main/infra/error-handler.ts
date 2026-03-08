import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { debug, isLocal } from '@/core/env'
import { AppError, SchemaError } from '@/core/errors'
import { log } from '@/infra/observability/log/logger'

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) {
  const requestId = request.id

  if (error instanceof ZodError) {
    const schemaError = SchemaError.fromZod(error)
    return reply.status(400).send({
      code: 'BAD_REQUEST',
      message: schemaError.message,
      requestId
    })
  }

  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      code: error.code,
      message: error.message,
      requestId
    })
  }

  if (error.validation) {
    return reply.status(400).send({
      code: 'BAD_REQUEST',
      message: error.message,
      requestId
    })
  }

  if (error.statusCode === 404) {
    return reply.status(404).send({
      code: 'NOT_FOUND',
      message: error.message || 'Resource not found',
      requestId
    })
  }

  if (isLocal || debug) {
    log.error(error)
  }

  if (error instanceof SyntaxError && error.message.includes('JSON')) {
    return reply.status(400).send({
      code: 'BAD_REQUEST',
      message: 'Invalid JSON payload provided. Verify the Content-Type header.',
      requestId
    })
  }

  log.error(
    {
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      method: request.method,
      url: request.url
    },
    'Request error'
  )

  const statusCode = error.statusCode ?? 500

  return reply.status(statusCode).send({
    code: statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'ERROR',
    message: statusCode >= 500 ? 'Internal Server Error' : error.message,
    requestId
  })
}
