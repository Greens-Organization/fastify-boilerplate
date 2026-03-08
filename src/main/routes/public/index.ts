import type { FastifyPluginAsync } from 'fastify'
import { CONSTANTS } from '@/infra/common/constants'
import { statusRoute } from './status'

export const publicRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.register(statusRoute, { prefix: CONSTANTS.API_HEALTH_ENDPOINT })
}
