import type { Knex } from 'knex'
import { uuidv7 } from '@/core/utils/uuid'
import type { CreateUserInput, UpdateUserInput, User } from './interface'

export class UserRepository {
  constructor(private readonly db: Knex) {}

  async findById(id: string): Promise<User | null> {
    const user = await this.db
      .from<User>('users')
      .where({ id })
      .whereNull('deleted_at')
      .first()

    return user ?? null
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.db
      .from<User>('users')
      .where({ email })
      .whereNull('deleted_at')
      .first()

    return user ?? null
  }

  async findByUsername(username: string): Promise<User | null> {
    const user = await this.db
      .from<User>('users')
      .where({ username })
      .whereNull('deleted_at')
      .first()

    return user ?? null
  }

  async findAll(): Promise<User[]> {
    return this.db
      .from<User>('users')
      .whereNull('deleted_at')
      .orderBy('created_at', 'desc')
  }

  async create(input: CreateUserInput): Promise<User> {
    const [inserted] = await this.db('users')
      .insert({ id: uuidv7(), ...input })
      .returning('*')
    return inserted as User
  }

  async update(id: string, input: UpdateUserInput): Promise<number> {
    return this.db('users')
      .where({ id })
      .whereNull('deleted_at')
      .update({ ...input, updated_at: this.db.fn.now() })
  }

  async softDelete(id: string): Promise<number> {
    return this.db('users')
      .where({ id })
      .whereNull('deleted_at')
      .update({ deleted_at: this.db.fn.now(), active: false })
  }
}
