import type { FastifyPluginAsync } from 'fastify'
import { env } from '@/core/env'
import { makeUserService } from '@/core/services'
import { CONSTANTS } from '@/infra/common/constants'
import { httpCheckRoute } from './check/http-post'
import { createUserRoutes } from './user'

export const v1Routes: FastifyPluginAsync = async (fastify) => {
  /**
   * Scalar API Documentation UI
   */
  await fastify.register(import('@scalar/fastify-api-reference'), {
    routePrefix: '/',
    configuration: {
      url: `${CONSTANTS.API_REST_V1}/openapi`,
      servers: [
        {
          url: `http://localhost:${env.PORT}${CONSTANTS.API_REST_V1}`,
          description: 'Dev server'
        }
      ],
      theme: 'purple',
      layout: 'modern',
      metaData: {
        title: 'Fastify Boilerplate API',
        description: 'Start building with Eco System API',
        ogDescription: 'API Reference',
        ogTitle: 'Fastify Boilerplate API'
      }
    }
  })

  /**
   * Authentication middleware
   * Applied to all routes except docs
   */
  // fastify.addHook('onRequest', authMiddleware)

  /**
   * API Routes
   */
  fastify.register(httpCheckRoute, { prefix: '/check' })
  fastify.register(createUserRoutes({ userService: makeUserService() }), {
    prefix: '/user'
  })
}
