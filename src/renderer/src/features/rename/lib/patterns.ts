import { splitExtension } from './renameRules'

export type Pattern = 'SORT' | 'ORIGINAL' | 'SMALL'

export interface PatternFile {
  name: string
  isDirectory: boolean
}

const TIFF_EXT = /\.(tiff|tif)$/i
const JPEG_EXT = /\.(jpg|jpeg)$/i
const DATE_PREFIX = /^\d{4}([-_])\d{2}\1\d{2}/
const FOUR_DIGIT_NAME = /^\d{4}$/

function baseNameOf(name: string): string {
  return splitExtension(name).base
}

export function computeNewName(
  pattern: Pattern,
  fileName: string,
  position: number,
  folderDate: string | null
): string {
  const { ext } = splitExtension(fileName)
  switch (pattern) {
    case 'SORT':
      return `${String(20 + position * 20).padStart(4, '0')}${ext}`
    case 'ORIGINAL':
      return `${folderDate}_${String(position + 1).padStart(3, '0')}${ext}`
    case 'SMALL':
      return `${folderDate}_s_${String(position + 1).padStart(3, '0')}${ext}`
  }
}

export function computeNewNames(
  pattern: Pattern,
  fileNames: string[],
  folderDate: string | null
): string[] {
  return fileNames.map((name, index) => computeNewName(pattern, name, index, folderDate))
}

export function preselectPattern(files: PatternFile[], folderDate: string | null): Pattern | null {
  const names = files.filter((f) => !f.isDirectory).map((f) => f.name)

  const sortMatches = names.some((n) => TIFF_EXT.test(n) && DATE_PREFIX.test(baseNameOf(n)))
  const originalMatches =
    folderDate !== null &&
    names.some((n) => TIFF_EXT.test(n) && FOUR_DIGIT_NAME.test(baseNameOf(n)))
  const smallMatches = folderDate !== null && names.some((n) => JPEG_EXT.test(n))

  const matched = [
    sortMatches && ('SORT' as const),
    originalMatches && ('ORIGINAL' as const),
    smallMatches && ('SMALL' as const)
  ].filter((p): p is Pattern => p !== false)

  return matched.length === 1 ? matched[0] : null
}
