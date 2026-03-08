export interface User {
  id?: string
  username: string
  full_name: string | null
  email: string
  password: string
  active: boolean
  deleted_at: Date | null
  created_at: Date
  updated_at: Date
}

export type CreateUserInput = Pick<User, 'username' | 'email' | 'password'> &
  Partial<Pick<User, 'full_name'>>

export type UpdateUserInput = Partial<
  Pick<User, 'username' | 'full_name' | 'email' | 'password' | 'active'>
>
