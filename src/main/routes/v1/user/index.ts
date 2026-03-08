import type { FastifyPluginAsync } from 'fastify'
import type { z } from 'zod'
import type { UserService } from '@/core/services'
import {
  CreateUserSchema,
  MessageResponseSchema,
  UpdateUserSchema,
  UserListResponseSchema,
  UserParamsSchema,
  UserResponseSchema
} from './schema'

/**
 * Unwraps an Either result — returns data on success, throws AppError on failure.
 * The centralized errorHandler catches AppError and maps to HTTP response.
 */
function unwrap<T>(
  result: { success: true; data: T } | { success: false; error: Error }
): T {
  if (!result.success) throw result.error
  return result.data
}

export function createUserRoutes(deps: {
  userService: UserService
}): FastifyPluginAsync {
  const { userService } = deps

  return async (fastify) => {
    fastify.get('/', {
      schema: {
        tags: ['user'],
        summary: 'List all users',
        response: { 200: UserListResponseSchema }
      },
      handler: async () => {
        return unwrap(await userService.getAllUsers())
      }
    })

    fastify.get<{ Params: z.infer<typeof UserParamsSchema> }>('/:id', {
      schema: {
        tags: ['user'],
        summary: 'Get user by id',
        params: UserParamsSchema,
        response: { 200: UserResponseSchema }
      },
      handler: async (request) => {
        return unwrap(await userService.getUser(request.params.id))
      }
    })

    fastify.post<{ Body: z.infer<typeof CreateUserSchema> }>('/', {
      schema: {
        tags: ['user'],
        summary: 'Create a new user',
        body: CreateUserSchema,
        response: { 201: UserResponseSchema }
      },
      handler: async (request, reply) => {
        const user = unwrap(await userService.createUser(request.body))
        return reply.status(201).send(user)
      }
    })

    fastify.put<{
      Params: z.infer<typeof UserParamsSchema>
      Body: z.infer<typeof UpdateUserSchema>
    }>('/:id', {
      schema: {
        tags: ['user'],
        summary: 'Update a user',
        params: UserParamsSchema,
        body: UpdateUserSchema,
        response: { 200: UserResponseSchema }
      },
      handler: async (request) => {
        return unwrap(
          await userService.updateUser(request.params.id, request.body)
        )
      }
    })

    fastify.delete<{ Params: z.infer<typeof UserParamsSchema> }>('/:id', {
      schema: {
        tags: ['user'],
        summary: 'Delete a user',
        params: UserParamsSchema,
        response: { 200: MessageResponseSchema }
      },
      handler: async (request) => {
        unwrap(await userService.deleteUser(request.params.id))
        return { message: 'User deleted successfully' }
      }
    })
  }
}
