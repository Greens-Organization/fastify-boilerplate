import type { FastifyInstance } from 'fastify'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { AppError, left, right } from '@/core/errors'
import type { User } from '@/core/repositories'

const mockUser: User = {
  id: '01961a1e-0000-7000-8000-000000000001',
  username: 'johndoe',
  full_name: 'John Doe',
  email: 'john@example.com',
  password: 'hashed_password',
  active: true,
  deleted_at: null,
  created_at: new Date('2026-01-01'),
  updated_at: new Date('2026-01-01')
}

const mockUserService = {
  getUser: vi.fn(),
  getAllUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn()
}

vi.mock('@/core/services', () => ({
  makeUserService: () => mockUserService,
  UserService: vi.fn()
}))

let app: FastifyInstance

beforeAll(async () => {
  const { createTestApp } = await import('../helpers/build-app')
  app = createTestApp()
  await app.ready()
})

afterAll(async () => {
  await app.close()
})

describe('GET /api/v1/user', () => {
  it('should return 200 with user list', async () => {
    mockUserService.getAllUsers.mockResolvedValue(right([mockUser]))

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/user'
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body).toHaveLength(1)
    expect(body[0].username).toBe('johndoe')
  })

  it('should return 200 with empty array when no users', async () => {
    mockUserService.getAllUsers.mockResolvedValue(right([]))

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/user'
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual([])
  })
})

describe('GET /api/v1/user/:id', () => {
  it('should return 200 with user when found', async () => {
    mockUserService.getUser.mockResolvedValue(right(mockUser))

    const response = await app.inject({
      method: 'GET',
      url: `/api/v1/user/${mockUser.id}`
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().username).toBe('johndoe')
  })

  it('should return 404 when user not found', async () => {
    mockUserService.getUser.mockResolvedValue(
      left(new AppError('NOT_FOUND', 'User not found'))
    )

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/user/01961a1e-0000-7000-8000-000000000099'
    })

    expect(response.statusCode).toBe(404)
    expect(response.json().code).toBe('NOT_FOUND')
  })

  it('should return 400 when id is not a valid UUID', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/user/not-a-uuid'
    })

    expect(response.statusCode).toBe(400)
  })
})

describe('POST /api/v1/user', () => {
  const validBody = {
    username: 'newuser',
    email: 'new@example.com',
    password: 'password123'
  }

  it('should return 201 when user created', async () => {
    mockUserService.createUser.mockResolvedValue(
      right({ ...mockUser, ...validBody })
    )

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/user',
      payload: validBody
    })

    expect(response.statusCode).toBe(201)
    expect(response.json().username).toBe('newuser')
  })

  it('should return 409 when email already exists', async () => {
    mockUserService.createUser.mockResolvedValue(
      left(new AppError('CONFLICT', 'Email already in use'))
    )

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/user',
      payload: validBody
    })

    expect(response.statusCode).toBe(409)
    expect(response.json().code).toBe('CONFLICT')
  })

  it('should return 400 when body is missing required fields', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/user',
      payload: { username: 'test' }
    })

    expect(response.statusCode).toBe(400)
  })

  it('should return 400 when password is too short', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/user',
      payload: { ...validBody, password: '123' }
    })

    expect(response.statusCode).toBe(400)
  })

  it('should return 400 when email is invalid', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/user',
      payload: { ...validBody, email: 'not-an-email' }
    })

    expect(response.statusCode).toBe(400)
  })

  it('should return 400 when username is too short', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/user',
      payload: { ...validBody, username: 'ab' }
    })

    expect(response.statusCode).toBe(400)
  })
})

describe('PUT /api/v1/user/:id', () => {
  it('should return 200 with updated user', async () => {
    mockUserService.updateUser.mockResolvedValue(
      right({ ...mockUser, username: 'updated' })
    )

    const response = await app.inject({
      method: 'PUT',
      url: `/api/v1/user/${mockUser.id}`,
      payload: { username: 'updated' }
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().username).toBe('updated')
  })

  it('should return 404 when user not found', async () => {
    mockUserService.updateUser.mockResolvedValue(
      left(new AppError('NOT_FOUND', 'User not found'))
    )

    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/user/01961a1e-0000-7000-8000-000000000099',
      payload: { username: 'updated' }
    })

    expect(response.statusCode).toBe(404)
  })
})

describe('DELETE /api/v1/user/:id', () => {
  it('should return 200 with success message', async () => {
    mockUserService.deleteUser.mockResolvedValue(right(undefined))

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/v1/user/${mockUser.id}`
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().message).toBe('User deleted successfully')
  })

  it('should return 404 when user not found', async () => {
    mockUserService.deleteUser.mockResolvedValue(
      left(new AppError('NOT_FOUND', 'User not found'))
    )

    const response = await app.inject({
      method: 'DELETE',
      url: '/api/v1/user/01961a1e-0000-7000-8000-000000000099'
    })

    expect(response.statusCode).toBe(404)
  })
})
