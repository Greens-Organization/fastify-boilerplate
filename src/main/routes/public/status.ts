import type { FastifyPluginAsync } from 'fastify'
import { isServerShuttingDown } from '@/main/infra/graceful-shutdown'

export const statusRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get('/', async (_request, reply) => {
    if (isServerShuttingDown()) {
      return reply.status(503).send({
        status: 'shutting_down',
        message: 'Server is gracefully shutting down'
      })
    }

    return reply.send({ status: 'ok' })
  })
}
