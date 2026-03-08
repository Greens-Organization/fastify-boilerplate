import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    verbose: true,
    globals: true,
    timeout: 30000,
    include: ['__tests__/**/*.{test,spec}.{ts,js}'],
    exclude: ['node_modules/'],
    coverage: {
      enabled: true,
      exclude: [
        'node_modules/',
        'src/infra/db/migrations/',
        'src/infra/db/seeds/',
        'src/infra/db/knexfile.ts',
        '__tests__/'
      ]
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
