import type { ZodError } from 'zod'

// ---------------------------------------------------------------------------
// Error Codes
// See more in https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
// ---------------------------------------------------------------------------

export const ErrorCodes = [
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'PAYMENT_REQUIRED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'INTERNAL_SERVER_ERROR'
] as const

export type ErrorCode = (typeof ErrorCodes)[number]

const codeStatusMap: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  PAYMENT_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
}

export function codeToStatus(code: ErrorCode): number {
  return codeStatusMap[code]
}

export function statusToCode(status: number): ErrorCode {
  for (const [code, s] of Object.entries(codeStatusMap)) {
    if (s === status) return code as ErrorCode
  }
  return 'INTERNAL_SERVER_ERROR'
}

// ---------------------------------------------------------------------------
// AppError — base error class (framework-agnostic)
// ---------------------------------------------------------------------------

export class AppError extends Error {
  public readonly code: ErrorCode
  public readonly statusCode: number

  constructor(code: ErrorCode, message: string) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.statusCode = codeToStatus(code)
  }
}

// ---------------------------------------------------------------------------
// SchemaError — Zod validation errors
// ---------------------------------------------------------------------------

export class SchemaError extends AppError {
  constructor(message: string) {
    super('BAD_REQUEST', message)
    this.name = 'SchemaError'
  }

  static fromZod(error: ZodError): SchemaError {
    const messages = error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    return new SchemaError(messages)
  }
}

// ---------------------------------------------------------------------------
// Either pattern
// ---------------------------------------------------------------------------

export type Either<L, R> =
  | { success: false; error: L }
  | { success: true; data: R }

export function left<L>(error: L): Either<L, never> {
  return { success: false, error }
}

export function right<R>(data: R): Either<never, R> {
  return { success: true, data }
}
