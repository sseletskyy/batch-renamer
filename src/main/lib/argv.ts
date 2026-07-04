// Finder's Services menu (an Automator Quick Action, see docs) launches the app
// as `open -a "Batch Renamer" "<folder>"`, appending the path as a plain argv entry.
export function folderPathFromArgv(argv: string[], exePath: string): string | null {
  return argv.find((arg) => !arg.startsWith('-') && arg !== exePath) ?? null
}
