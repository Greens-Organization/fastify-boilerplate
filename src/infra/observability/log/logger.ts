import fs from 'node:fs'
import pino, { type TransportTargetOptions } from 'pino'
import { env, isLocal } from '@/core/env'

/**
 * Check if we're in pretty mode
 */
const isPretty = process.env.LOG_PRETTY === 'true'

const transports: TransportTargetOptions[] = []

transports.push({
  level: 'info',
  target: 'pino-pretty',
  options: {
    colorize: true,
    translateTime: 'HH:MM:ss',
    ignore: 'pid,hostname',
    messageFormat: '{msg}',
    hideObject: false,
    singleLine: false,
    useLevelLabels: true,
    levelFirst: true
  }
})

if (isLocal || env.FILE_LOG) {
  const logDirectory = './logs'

  if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory)
  }

  transports.push({
    target: 'pino/file',
    options: {
      destination: `${logDirectory}/app.log`,
      mkdir: true
    }
  })
}

/**
 * Examples:
 * ```ts
 * log.error('This is a error log.');
 * ```
 * ```ts
 * log.debug('This is a debug log.');
 * ```
 * ```ts
 * log.warn('This is a warn log.');
 * ```
 * ```ts
 * log.info({ user: 'john_doe', action: 'login_attempt' }, 'User action.');
 * ```
 */
/**
 * Base config shared between Fastify logger and standalone logger
 * Fastify provides its own req/res serializers, so we keep those separate
 */
export const loggerConfig = {
  level: process.env.LOG_LEVEL || 'info',
  ...(isPretty && {
    transport: {
      targets: transports
    }
  })
}

export const log = pino({
  ...loggerConfig,
  serializers: {
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
    err: pino.stdSerializers.err
  }
})
