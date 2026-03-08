import z from 'zod'
import 'dotenv/config'

const booleanSchema = z.stringbool({
  truthy: ['yes', 'true'],
  falsy: ['no', 'false']
})

export const EnvSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production', 'local'])
    .default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().default(3003),
  DEBUG: booleanSchema.default(false),
  FILE_LOG: booleanSchema.default(false),
  SHOW_ROUTES: booleanSchema.default(false),
  SKIP_GRACEFUL: booleanSchema.default(false),

  API_URL: z.url().optional().default('http://localhost:3000'),

  ADMIN_EMAIL: z.email().default('admin@admin.com'),
  ADMIN_PASSWORD: z.string().min(1).default('admin'),
  ADMIN_NAME: z.string().min(1).default('Admin'),

  // Database
  DATABASE_URL: z
    .string()
    .default('postgres://admin:admin@localhost:5432/todo'),

  // Timezone configuration (IANA timezone database format)
  TZ: z.string().default('America/Sao_Paulo')
})

function loadEnv() {
  const result = EnvSchema.safeParse(process.env)
  if (!result.success) {
    console.error(z.treeifyError(result.error))
    throw new Error('❌ Invalid environment variables.')
  }
  return result.data
}

export const env = loadEnv()

export const isProduction = env.NODE_ENV === 'production'
export const isDevelopment = env.NODE_ENV === 'development'
export const isLocal = env.NODE_ENV === 'local'
export const debug = env.DEBUG
