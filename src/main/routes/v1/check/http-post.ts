import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'

const CheckSchema = z.object({
  url: z.url(),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE']).default('GET')
})

const CheckResponseSchema = z.object({
  id: z.string(),
  status: z.enum(['success', 'failed']),
  responseTime: z.number()
})

export const httpCheckRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post('/http', {
    schema: {
      description:
        'Creates and executes an HTTP check. Requires authentication.',
      tags: ['check'],
      summary: 'Run a single HTTP check',
      body: CheckSchema,
      response: {
        200: CheckResponseSchema
      }
    },
    handler: async (request, reply) => {
      const body = request.body as z.infer<typeof CheckSchema>
      const startTime = Date.now()

      try {
        await fetch(body.url, { method: body.method })
        const responseTime = Date.now() - startTime

        return reply.send({
          id: `check_${Date.now()}`,
          status: 'success' as const,
          responseTime
        })
      } catch {
        const responseTime = Date.now() - startTime

        return reply.send({
          id: `check_${Date.now()}`,
          status: 'failed' as const,
          responseTime
        })
      }
    }
  })
}
