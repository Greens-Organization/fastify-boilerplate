import type { Knex } from 'knex'

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary()

    table.string('username').notNullable().unique()
    table.string('full_name').nullable()
    table.string('email').notNullable().unique()
    table.text('password').notNullable()
    table.boolean('active').notNullable().defaultTo(true)

    table.timestamp('deleted_at').nullable()
    table.timestamps(true, true)
  })
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('users')
}
