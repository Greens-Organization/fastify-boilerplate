import { z } from 'zod'

export const UserParamsSchema = z.object({
  id: z.uuidv7()
})

export const CreateUserSchema = z.object({
  username: z.string().min(3),
  full_name: z.string().min(1).optional(),
  email: z.email(),
  password: z.string().min(6)
})

export const UpdateUserSchema = z.object({
  username: z.string().min(3).optional(),
  full_name: z.string().min(1).optional(),
  email: z.email().optional(),
  password: z.string().min(6).optional(),
  active: z.boolean().optional()
})

export const UserResponseSchema = z.object({
  id: z.uuidv7(),
  username: z.string(),
  full_name: z.string().nullable(),
  email: z.string(),
  active: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
})

export const UserListResponseSchema = z.array(UserResponseSchema)

export const MessageResponseSchema = z.object({
  message: z.string()
})
