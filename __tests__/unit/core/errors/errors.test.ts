import { describe, expect, it } from 'vitest'
import { ZodError, type z } from 'zod'
import {
  AppError,
  codeToStatus,
  left,
  right,
  SchemaError,
  statusToCode
} from '@/core/errors'

describe('codeToStatus', () => {
  it.each([
    ['BAD_REQUEST', 400],
    ['UNAUTHORIZED', 401],
    ['PAYMENT_REQUIRED', 402],
    ['FORBIDDEN', 403],
    ['NOT_FOUND', 404],
    ['CONFLICT', 409],
    ['INTERNAL_SERVER_ERROR', 500]
  ] as const)('should map %s to %d', (code, status) => {
    expect(codeToStatus(code)).toBe(status)
  })
})

describe('statusToCode', () => {
  it.each([
    [400, 'BAD_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [402, 'PAYMENT_REQUIRED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [500, 'INTERNAL_SERVER_ERROR']
  ] as const)('should map %d to %s', (status, code) => {
    expect(statusToCode(status)).toBe(code)
  })

  it('should return INTERNAL_SERVER_ERROR for unknown status', () => {
    expect(statusToCode(999)).toBe('INTERNAL_SERVER_ERROR')
    expect(statusToCode(0)).toBe('INTERNAL_SERVER_ERROR')
  })
})

describe('AppError', () => {
  it('should create an error with correct properties', () => {
    const error = new AppError('NOT_FOUND', 'User not found')

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('AppError')
    expect(error.code).toBe('NOT_FOUND')
    expect(error.statusCode).toBe(404)
    expect(error.message).toBe('User not found')
  })

  it('should map each code to the correct statusCode', () => {
    const error = new AppError('CONFLICT', 'Duplicate')
    expect(error.statusCode).toBe(409)
  })
})

describe('SchemaError', () => {
  it('should have BAD_REQUEST code and SchemaError name', () => {
    const error = new SchemaError('Invalid input')

    expect(error).toBeInstanceOf(AppError)
    expect(error.name).toBe('SchemaError')
    expect(error.code).toBe('BAD_REQUEST')
    expect(error.statusCode).toBe(400)
  })

  it('should format ZodError with single issue', () => {
    const zodError = new ZodError([
      {
        code: 'too_small',
        origin: 'string',
        minimum: 6,
        inclusive: true,
        exact: false,
        message: 'String must contain at least 6 character(s)',
        path: ['password']
      } as z.core.$ZodIssue
    ])

    const error = SchemaError.fromZod(zodError)
    expect(error.message).toBe(
      'password: String must contain at least 6 character(s)'
    )
  })

  it('should format ZodError with multiple issues separated by semicolons', () => {
    const zodError = new ZodError([
      {
        code: 'invalid_type',
        expected: 'string',
        received: 'undefined',
        message: 'Required',
        path: ['email']
      } as z.core.$ZodIssue,
      {
        code: 'too_small',
        origin: 'string',
        minimum: 3,
        inclusive: true,
        exact: false,
        message: 'Too short',
        path: ['username']
      } as z.core.$ZodIssue
    ])

    const error = SchemaError.fromZod(zodError)
    expect(error.message).toBe('email: Required; username: Too short')
  })

  it('should handle nested paths', () => {
    const zodError = new ZodError([
      {
        code: 'invalid_type',
        expected: 'string',
        received: 'number',
        message: 'Expected string',
        path: ['address', 'street']
      } as z.core.$ZodIssue
    ])

    const error = SchemaError.fromZod(zodError)
    expect(error.message).toBe('address.street: Expected string')
  })
})

describe('Either', () => {
  it('left() should return { success: false, error }', () => {
    const result = left('something went wrong')
    expect(result).toEqual({ success: false, error: 'something went wrong' })
  })

  it('right() should return { success: true, data }', () => {
    const result = right(42)
    expect(result).toEqual({ success: true, data: 42 })
  })

  it('should support type narrowing', () => {
    const result = Math.random() > 0.5 ? right('ok') : left(new Error('fail'))

    if (result.success) {
      expect(result.data).toBe('ok')
    } else {
      expect(result.error).toBeInstanceOf(Error)
    }
  })
})
