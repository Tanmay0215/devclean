import { shell } from 'electron';
import { execFile } from 'child_process';
import { promisify } from 'util';
import type { CleanResult, CleanProgress } from '../../shared/types';
import { getDiskUsage, formatBytes } from './size.service';

const execFileAsync = promisify(execFile);

/**
 * Deletes a path permanently using `rm -rf`.
 * Validates the path isn't a root/home dir before proceeding.
 */
async function permanentDelete(folderPath: string): Promise<void> {
  // Hard safety guard — never delete root, home, or short paths
  const safe = folderPath.split('/').filter(Boolean);
  if (safe.length < 3) {
    throw new Error(`Refusing to delete shallow path: ${folderPath}`);
  }
  await execFileAsync('rm', ['-rf', '--', folderPath], { timeout: 120_000 });
}

/**
 * Cleans each path either by moving to Trash (default) or permanently deleting.
 */
export async function cleanFolders(
  paths: string[],
  onProgress: (p: CleanProgress) => void,
  permanent = false,
): Promise<CleanResult> {
  const cleaned: string[] = [];
  const failed: CleanResult['failed'] = [];
  let freedBytes = 0;

  for (let i = 0; i < paths.length; i++) {
    const p = paths[i];
    onProgress({ done: i, total: paths.length, currentPath: p });

    const bytes = await getDiskUsage(p);

    try {
      if (permanent) {
        await permanentDelete(p);
      } else {
        await shell.trashItem(p);
      }
      cleaned.push(p);
      if (bytes > 0) freedBytes += bytes;
    } catch (err) {
      failed.push({
        path: p,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  onProgress({ done: paths.length, total: paths.length, currentPath: '' });

  return { cleaned, failed, freedBytes, freedHuman: formatBytes(freedBytes) };
}
