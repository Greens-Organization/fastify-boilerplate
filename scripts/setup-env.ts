#!/usr/bin/env bun
import { $ } from 'bun'
import { colors, log, promptUser } from './utils'

type AutoGenSetup = Record<string, () => string>

const autoGenSetups: AutoGenSetup = {
  AUTH_SECRET() {
    const length = 32
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/!@^*'
    let result = ''
    const array = new Uint8Array(length)
    crypto.getRandomValues(array)

    for (let i = 0; i < length; i++) {
      const byte = array[i]
      if (byte !== undefined) {
        result += chars[byte % chars.length]
      }
    }

    return result
  }
}

async function updateFileHeader(filePath: string): Promise<void> {
  const fileContent = await Bun.file(filePath).text()

  const oldHeader = '# WARN: Use bun run setup:env (recommended)'
  const newHeader = '# WARN: auto generate using by bun run setup:env'
  const updatedContent = fileContent.replace(oldHeader, newHeader)

  await Bun.write(filePath, updatedContent)
}

async function processAutoGenVariables(filePath: string): Promise<void> {
  const fileContent = await Bun.file(filePath).text()
  const lines = fileContent.split('\n')

  const autoGenVars: Array<{
    original: string
    env: string
    generator: () => string
  }> = []

  for (const line of lines) {
    const match = line.match(/^([A-Z_]+)_AUTO_GEN=/)
    if (match) {
      const env = match[1] as string
      const generator = autoGenSetups[env]

      if (generator) {
        autoGenVars.push({ original: line, env, generator })
      }
    }
  }

  if (autoGenVars.length === 0) {
    log.info('No AUTO_GEN variables found.')
    return
  }

  console.log(
    `\nFound ${colors.cyan}${autoGenVars.length}${colors.reset} AUTO_GEN variable(s):`
  )
  for (const { env } of autoGenVars) {
    log.dim(`   ${env}_AUTO_GEN`)
  }

  const shouldAutoGen = await promptUser(
    `\nDo you want to auto-generate these variables? ${colors.dim}(Y/n)${colors.reset}: `
  )

  if (
    shouldAutoGen.toLowerCase() === 'n' &&
    shouldAutoGen.toLowerCase() === 'no'
  ) {
    log.info(
      'Auto-generation skipped. AUTO_GEN variables will remain in the file.'
    )
    return
  }

  let updatedContent = fileContent

  for (const { original, env, generator } of autoGenVars) {
    const generatedValue = generator()
    updatedContent = updatedContent.replace(
      original,
      `${env}=${generatedValue}`
    )

    log.success(
      `${env} generated successfully (${generatedValue.length} characters)`
    )
  }

  await Bun.write(filePath, updatedContent)

  log.success(
    `File ${colors.cyan}${filePath}${colors.reset} updated with generated variables`
  )
}

async function main() {
  log.header('Eco System API - Environment Setup')

  const exampleFile = '.env.example'
  const exampleExists = await Bun.file(exampleFile).exists()

  if (!exampleExists) {
    log.error(
      `The file ${colors.cyan}${exampleFile}${colors.reset} was not found!`
    )
    process.exit(1)
  }

  console.log('Enter the name of the environment file you want to create:')
  log.dim(
    `   (Press Enter to use the default: ${colors.cyan}.env${colors.reset})`
  )

  const input = await promptUser(`\n${colors.green}>${colors.reset} `)

  const targetFile = input || '.env'

  console.log(`\nTarget file: ${colors.cyan}${targetFile}${colors.reset}`)

  const targetExists = await Bun.file(targetFile).exists()

  if (targetExists) {
    log.warning(
      `The file ${colors.cyan}${targetFile}${colors.reset} already exists!`
    )

    const overwrite = await promptUser(
      `   Do you want to overwrite it? ${colors.dim}(y/N)${colors.reset}: `
    )

    if (overwrite.toLowerCase() !== 'y' && overwrite.toLowerCase() !== 'yes') {
      log.error('Operation cancelled.')
      process.exit(0)
    }
  }

  console.log(
    `\nCopying content from ${colors.cyan}${exampleFile}${colors.reset} to ${colors.cyan}${targetFile}${colors.reset}...`
  )

  await $`cp ${exampleFile} ${targetFile}`.quiet()

  log.success(
    `File ${colors.cyan}${targetFile}${colors.reset} created successfully`
  )

  await updateFileHeader(targetFile)
  await processAutoGenVariables(targetFile)
  console.log(
    `\n${colors.green}Done!${colors.reset} You can manually edit the file ${colors.cyan}${targetFile}${colors.reset} whenever you want.\n`
  )

  process.exit(0)
}

main().catch((error) => {
  log.error(error.message)
  process.exit(1)
})
