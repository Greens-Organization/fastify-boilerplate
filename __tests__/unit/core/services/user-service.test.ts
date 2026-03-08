import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User, UserRepository } from '@/core/repositories'
import { UserService } from '@/core/services'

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

function createMockRepository(): UserRepository {
  return {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    findByUsername: vi.fn(),
    findAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    softDelete: vi.fn()
  } as unknown as UserRepository
}

describe('UserService', () => {
  let service: UserService
  let repo: ReturnType<typeof createMockRepository>

  beforeEach(() => {
    repo = createMockRepository()
    service = new UserService(repo as UserRepository)
  })

  describe('getUser', () => {
    it('should return right with user when found', async () => {
      vi.mocked(repo.findById).mockResolvedValue(mockUser)

      const result = await service.getUser(mockUser.id!)

      expect(result).toEqual({ success: true, data: mockUser })
      expect(repo.findById).toHaveBeenCalledWith(mockUser.id)
    })

    it('should return left with NOT_FOUND when user does not exist', async () => {
      vi.mocked(repo.findById).mockResolvedValue(null)

      const result = await service.getUser('nonexistent-id')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('NOT_FOUND')
      }
    })
  })

  describe('getAllUsers', () => {
    it('should return right with user array', async () => {
      vi.mocked(repo.findAll).mockResolvedValue([mockUser])

      const result = await service.getAllUsers()

      expect(result).toEqual({ success: true, data: [mockUser] })
    })

    it('should return right with empty array when no users', async () => {
      vi.mocked(repo.findAll).mockResolvedValue([])

      const result = await service.getAllUsers()

      expect(result).toEqual({ success: true, data: [] })
    })
  })

  describe('createUser', () => {
    const input = {
      username: 'newuser',
      email: 'new@example.com',
      password: 'password123'
    }

    it('should return right with created user', async () => {
      vi.mocked(repo.findByEmail).mockResolvedValue(null)
      vi.mocked(repo.findByUsername).mockResolvedValue(null)
      vi.mocked(repo.create).mockResolvedValue({ ...mockUser, ...input })

      const result = await service.createUser(input)

      expect(result.success).toBe(true)
      expect(repo.create).toHaveBeenCalledWith(input)
    })

    it('should return left with CONFLICT when email already exists', async () => {
      vi.mocked(repo.findByEmail).mockResolvedValue(mockUser)

      const result = await service.createUser(input)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('CONFLICT')
        expect(result.error.message).toContain(input.email)
      }
      expect(repo.create).not.toHaveBeenCalled()
    })

    it('should return left with CONFLICT when username already exists', async () => {
      vi.mocked(repo.findByEmail).mockResolvedValue(null)
      vi.mocked(repo.findByUsername).mockResolvedValue(mockUser)

      const result = await service.createUser(input)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('CONFLICT')
        expect(result.error.message).toContain(input.username)
      }
      expect(repo.create).not.toHaveBeenCalled()
    })
  })

  describe('updateUser', () => {
    const input = { username: 'updated' }

    it('should return right with updated user', async () => {
      vi.mocked(repo.update).mockResolvedValue(1)
      vi.mocked(repo.findById).mockResolvedValue({
        ...mockUser,
        username: 'updated'
      })

      const result = await service.updateUser(mockUser.id!, input)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.username).toBe('updated')
      }
    })

    it('should return left with NOT_FOUND when no rows affected', async () => {
      vi.mocked(repo.update).mockResolvedValue(0)

      const result = await service.updateUser('nonexistent-id', input)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('NOT_FOUND')
      }
    })

    it('should return left with NOT_FOUND when user not found after update', async () => {
      vi.mocked(repo.update).mockResolvedValue(1)
      vi.mocked(repo.findById).mockResolvedValue(null)

      const result = await service.updateUser(mockUser.id!, input)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('NOT_FOUND')
      }
    })
  })

  describe('deleteUser', () => {
    it('should return right with undefined on success', async () => {
      vi.mocked(repo.softDelete).mockResolvedValue(1)

      const result = await service.deleteUser(mockUser.id!)

      expect(result).toEqual({ success: true, data: undefined })
      expect(repo.softDelete).toHaveBeenCalledWith(mockUser.id)
    })

    it('should return left with NOT_FOUND when no rows affected', async () => {
      vi.mocked(repo.softDelete).mockResolvedValue(0)

      const result = await service.deleteUser('nonexistent-id')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.code).toBe('NOT_FOUND')
      }
    })
  })
})
