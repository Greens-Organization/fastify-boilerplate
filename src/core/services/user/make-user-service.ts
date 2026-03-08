import { UserRepository } from '@/core/repositories'
import { UserService } from '@/core/services/user/user-service'
import { db } from '@/infra/db'

export function makeUserService() {
  const userRepository = new UserRepository(db)
  return new UserService(userRepository)
}
