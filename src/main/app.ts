import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import Fastify from 'fastify'
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler
} from 'fastify-type-provider-zod'
import { env, isProduction } from '@/core/env'
import { CONSTANTS } from '@/infra/common/constants'
import { log, loggerConfig } from '@/infra/observability/log/logger'
import { errorHandler } from './infra/error-handler'
import { publicRoutes } from './routes/public'
import { v1Routes } from './routes/v1'

interface BuildAppOptions {
  rateLimitMax?: number
}

export function buildApp(options?: BuildAppOptions) {
  const app = Fastify({
    logger: loggerConfig,
    routerOptions: {
      ignoreTrailingSlash: true
    },
    genReqId: () => crypto.randomUUID()
  })

  /**
   * Zod type provider
   */
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  /**
   * Error handler
   */
  app.setErrorHandler(errorHandler)

  /**
   * Security plugins
   */
  app.register(helmet, {
    contentSecurityPolicy: isProduction ? undefined : false
  })
  app.register(cors)
  app.register(rateLimit, {
    max: options?.rateLimitMax ?? 100,
    timeWindow: '1 minute'
  })

  /**
   * Swagger / OpenAPI
   */
  app.register(swagger, {
    openapi: {
      openapi: '3.0.0',
      info: {
        version: '1.0.0',
        title: 'Fastify Boilerplate API',
        contact: {
          email: 'contact@greens.lat',
          url: 'https://greens.lat'
        },
        description:
          'Fastify Boilerplate API allows you to monitor and manage your infrastructure health checks, workspaces, and more.\n\nTo get started, create an account and authenticate.'
      },
      tags: [
        {
          name: 'check',
          description: 'HTTP check related endpoints'
        },
        {
          name: 'user',
          description: 'User management endpoints'
        }
      ],
      security: [{ CookieAuth: [] }],
      components: {
        securitySchemes: {
          CookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'better-auth.session_token',
            description: 'Session cookie set by Better Auth after login'
          }
        }
      }
    },
    transform: jsonSchemaTransform
  })

  /**
   * Public routes (No auth)
   */
  app.register(publicRoutes)

  /**
   * REST API v1
   */
  app.register(v1Routes, { prefix: CONSTANTS.API_REST_V1 })

  /**
   * Print routes in development
   */
  if (!isProduction && env.SHOW_ROUTES) {
    app.ready().then(() => {
      const routes = app.printRoutes({ commonPrefix: false })
      log.info(`Registered routes:\n${routes}`)
    })
  }

  return app
}
