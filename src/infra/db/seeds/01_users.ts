import type { Knex } from 'knex'
import { uuidv7 } from '../../../core/utils/uuid.ts'

export async function seed(knex: Knex): Promise<void> {
  await knex('users').del()

  await knex('users').insert([
    {
      id: uuidv7(),
      username: 'admin',
      full_name: 'Administrador',
      email: 'admin@admin.com',
      password: 'admin123',
      active: true
    },
    {
      id: uuidv7(),
      username: 'johndoe',
      full_name: 'John Doe',
      email: 'john@example.com',
      password: 'john123456',
      active: true
    },
    {
      id: uuidv7(),
      username: 'janedoe',
      full_name: null,
      email: 'jane@example.com',
      password: 'jane123456',
      active: false
    }
  ])
}
