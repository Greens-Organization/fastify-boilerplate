import { describe, expect, it } from 'vitest'
import { uuidv7 } from '@/core/utils/uuid'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('uuidv7', () => {
  it('should generate a valid UUID format (8-4-4-4-12)', () => {
    const id = uuidv7()
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    )
  })

  it('should have version 7 at position 14', () => {
    const id = uuidv7()
    expect(id[14]).toBe('7')
  })

  it('should have correct variant bits (8, 9, a, or b) at position 19', () => {
    const id = uuidv7()
    expect(['8', '9', 'a', 'b']).toContain(id[19])
  })

  it('should match full UUIDv7 regex', () => {
    for (let i = 0; i < 50; i++) {
      expect(uuidv7()).toMatch(UUID_REGEX)
    }
  })

  it('should generate unique UUIDs', () => {
    const ids = new Set(Array.from({ length: 100 }, () => uuidv7()))
    expect(ids.size).toBe(100)
  })

  it('should be sortable by creation time', async () => {
    const first = uuidv7()
    await new Promise((r) => setTimeout(r, 5))
    const second = uuidv7()
    await new Promise((r) => setTimeout(r, 5))
    const third = uuidv7()

    const sorted = [third, first, second].sort()
    expect(sorted).toEqual([first, second, third])
  })

  it('should return a 36-character string', () => {
    expect(uuidv7()).toHaveLength(36)
  })
})
