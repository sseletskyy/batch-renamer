import { stat, realpath } from 'fs/promises'

export async function resolveFolderPath(candidatePath: string): Promise<string> {
  const info = await stat(candidatePath)
  if (!info.isDirectory()) throw new Error(`Not a directory: "${candidatePath}"`)
  return realpath(candidatePath)
}
