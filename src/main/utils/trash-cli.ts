import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Move a path to the macOS Trash via AppleScript.
 * Used by the CLI (no Electron runtime available).
 */
export async function trashViaCli(folderPath: string): Promise<void> {
  // Escape double quotes in the path for AppleScript
  const safe = folderPath.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  await execAsync(
    `osascript -e 'tell application "Finder" to delete POSIX file "${safe}"'`,
    { timeout: 30_000 },
  );
}
