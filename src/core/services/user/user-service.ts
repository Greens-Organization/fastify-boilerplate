import { AppError, type Either, left, right } from '@/core/errors'
import type {
  CreateUserInput,
  UpdateUserInput,
  User,
  UserRepository
} from '@/core/repositories'

export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getUser(id: string): Promise<Either<AppError, User>> {
    const user = await this.userRepository.findById(id)

    if (!user) {
      return left(new AppError('NOT_FOUND', `User with id ${id} not found`))
    }

    return right(user)
  }

  async getAllUsers(): Promise<Either<AppError, User[]>> {
    const users = await this.userRepository.findAll()
    return right(users)
  }

  async createUser(input: CreateUserInput): Promise<Either<AppError, User>> {
    const existingEmail = await this.userRepository.findByEmail(input.email)
    if (existingEmail) {
      return left(
        new AppError('CONFLICT', `Email ${input.email} already in use`)
      )
    }

    const existingUsername = await this.userRepository.findByUsername(
      input.username
    )
    if (existingUsername) {
      return left(
        new AppError('CONFLICT', `Username ${input.username} already taken`)
      )
    }

    const user = await this.userRepository.create(input)
    return right(user)
  }

  async updateUser(
    id: string,
    input: UpdateUserInput
  ): Promise<Either<AppError, User>> {
    const rowsAffected = await this.userRepository.update(id, input)

    if (!rowsAffected) {
      return left(new AppError('NOT_FOUND', `User with id ${id} not found`))
    }

    const user = await this.userRepository.findById(id)

    if (!user) {
      return left(new AppError('NOT_FOUND', `User with id ${id} not found`))
    }

    return right(user)
  }

  async deleteUser(id: string): Promise<Either<AppError, void>> {
    const rowsAffected = await this.userRepository.softDelete(id)

    if (!rowsAffected) {
      return left(new AppError('NOT_FOUND', `User with id ${id} not found`))
    }

    return right(undefined)
  }
}
