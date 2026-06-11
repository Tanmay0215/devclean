import fs from 'fs/promises';
import path from 'path';
import type { ScannedFolder, ScanProgress } from '../../shared/types';
import { classifyFolder, SCANNABLE_NAMES } from './classifier.service';

/** Directories we never descend into (hidden internals, version control, etc.) */
const SKIP_ALWAYS = new Set([
  '.git',
  '.hg',
  '.svn',
  'Library',   // macOS system library
  '.Trash',
  '.Spotlight-V100',
  '.fseventsd',
  'System',
  'Applications',
  'Volumes',
]);

interface ScanOptions {
  onProgress: (p: ScanProgress) => void;
  signal?: AbortSignal;
}

/**
 * Recursively walks `rootDir`, finds regenerable directories, classifies them,
 * and streams results via the returned async iterator.
 *
 * We hand-roll the walker (rather than fast-glob) so we can:
 *   (a) skip descending into matched directories
 *   (b) abort mid-scan
 *   (c) process directory entries in breadth-first batches for concurrency
 */
export async function* scan(
  rootDir: string,
  opts: ScanOptions,
): AsyncGenerator<ScannedFolder> {
  const { onProgress, signal } = opts;
  let found = 0;

  // BFS queue
  const queue: string[] = [rootDir];

  while (queue.length > 0) {
    if (signal?.aborted) return;

    // Take up to 64 directories from the queue and process them in parallel
    const batch = queue.splice(0, Math.min(64, queue.length));

    const batchResults = await Promise.allSettled(
      batch.map(async (dir) => {
        const out: { children: string[]; matches: ScannedFolder[] } = {
          children: [],
          matches: [],
        };
        let entries;
        try {
          entries = await fs.readdir(dir, { withFileTypes: true });
        } catch {
          return out; // permission denied or stale symlink – skip silently
        }

        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          if (SKIP_ALWAYS.has(entry.name)) continue;
          // Skip hidden dirs that aren't in our scan list (reduces noise)
          if (entry.name.startsWith('.') && !SCANNABLE_NAMES.has(entry.name)) continue;

          const fullPath = path.join(dir, entry.name);

          if (SCANNABLE_NAMES.has(entry.name)) {
            const classified = await classifyFolder(fullPath, entry.name).catch(() => null);
            if (classified) {
              out.matches.push(classified);
              // Do NOT descend into matched dirs
            }
            // If classifyFolder returns null (false positive), we still don't recurse
            // into node_modules / .next etc. — they'd be huge and contain nothing useful.
          } else {
            out.children.push(fullPath);
          }
        }
        return out;
      }),
    );

    for (const result of batchResults) {
      if (result.status !== 'fulfilled') continue;
      for (const folder of result.value.matches) {
        found++;
        onProgress({ found, currentPath: folder.path });
        yield folder;
      }
      queue.push(...result.value.children);
    }
  }
}
