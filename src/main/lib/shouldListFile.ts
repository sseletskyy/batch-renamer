const IMAGE_EXT = /\.(tiff|tif|jpg|jpeg)$/i

/** Whether a directory entry belongs in the file list: an image file, not hidden, not a directory. */
export function shouldListFile(name: string, isDirectory: boolean): boolean {
  if (isDirectory) return false
  if (name.startsWith('.')) return false
  return IMAGE_EXT.test(name)
}
