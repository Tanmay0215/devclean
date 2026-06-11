import { execFile } from 'child_process';
import { promisify } from 'util';
import type { SizeUpdate } from '../../shared/types';

const execFileAsync = promisify(execFile);
const DU_TIMEOUT_MS = 15_000;
const SIZE_CONCURRENCY = 8;

export function formatBytes(bytes: number): string {
  if (bytes < 0) return '?';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Returns disk usage in bytes via `du -sk`. Returns -1 on error. */
export async function getDiskUsage(folderPath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync('du', ['-sk', folderPath], {
      timeout: DU_TIMEOUT_MS,
    });
    const kb = parseInt(stdout.split('\t')[0], 10);
    return isNaN(kb) ? -1 : kb * 1024;
  } catch {
    return -1;
  }
}

/** Calculate sizes for multiple folders with bounded concurrency. */
export async function calculateSizes(
  items: Array<{ id: string; path: string }>,
  onUpdate: (u: SizeUpdate) => void,
): Promise<void> {
  const queue = [...items];

  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) break;
      const bytes = await getDiskUsage(item.path);
      onUpdate({ id: item.id, sizeBytes: bytes, sizeHuman: formatBytes(bytes) });
    }
  }

  await Promise.all(Array.from({ length: SIZE_CONCURRENCY }, worker));
}
