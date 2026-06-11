import path from 'path';
import { scan } from '../../src/main/services/scanner.service';
import { formatBytes, calculateSizes } from '../../src/main/services/size.service';
import type { ScannedFolder, FolderType } from '../../src/shared/types';

const TYPE_COLORS: Partial<Record<FolderType, string>> = {
  node_modules:  '\x1b[33m',
  next_build:    '\x1b[37m',
  dist:          '\x1b[34m',
  build:         '\x1b[35m',
  pycache:       '\x1b[36m',
  cache:         '\x1b[33m',
  derived_data:  '\x1b[32m',
};
const RESET  = '\x1b[0m';
const DIM    = '\x1b[2m';
const BOLD   = '\x1b[1m';
const GREEN  = '\x1b[32m';
const YELLOW = '\x1b[33m';

function colorType(type: FolderType): string {
  return `${TYPE_COLORS[type] ?? ''}${type}${RESET}`;
}

export async function runScan(
  targetDir: string,
  opts: { json?: boolean; sizes?: boolean },
) {
  const resolvedDir = path.resolve(targetDir);
  if (!opts.json) {
    process.stdout.write(`\n${BOLD}DevClean${RESET} scanning ${DIM}${resolvedDir}${RESET}\n\n`);
  }

  const folders: ScannedFolder[] = [];

  for await (const folder of scan(resolvedDir, {
    onProgress: (p) => {
      if (!opts.json) process.stdout.write(`\r  Found ${p.found} artifacts…  `);
    },
  })) {
    folders.push(folder);
  }

  if (!opts.json) process.stdout.write('\r' + ' '.repeat(40) + '\r');

  if (folders.length === 0) {
    if (!opts.json) console.log(`${GREEN}✓ No regenerable artifacts found.${RESET}\n`);
    else console.log(JSON.stringify({ folders: [], totalSize: 0 }));
    return;
  }

  if (opts.sizes) {
    if (!opts.json) process.stdout.write('  Calculating sizes…\n');
    await calculateSizes(
      folders.map((f) => ({ id: f.id, path: f.path })),
      (u) => {
        const f = folders.find((x) => x.id === u.id);
        if (f) { f.sizeBytes = u.sizeBytes; f.sizeHuman = u.sizeHuman; }
      },
    );
  }

  if (opts.json) {
    const totalSize = folders.reduce((s, f) => s + Math.max(0, f.sizeBytes), 0);
    console.log(JSON.stringify({ folders, totalSize, totalSizeHuman: formatBytes(totalSize) }, null, 2));
    return;
  }

  console.log(`  Found ${BOLD}${folders.length}${RESET} regenerable artifact(s):\n`);

  const maxProject = Math.min(25, Math.max(...folders.map((f) => f.projectName.length)));
  const maxSize    = opts.sizes ? Math.max(...folders.map((f) => f.sizeHuman.length)) : 0;

  for (const f of folders) {
    const project = f.projectName.padEnd(maxProject).slice(0, maxProject);
    const size    = opts.sizes ? f.sizeHuman.padStart(Math.max(maxSize, 6)) : '';
    const safe    = f.isSafe ? `${GREEN}✓${RESET}` : `${YELLOW}!${RESET}`;
    console.log(
      `  ${safe} ${DIM}${project}${RESET}  ${colorType(f.type).padEnd(22)}  ` +
      `${DIM}${f.path}${RESET}` +
      (opts.sizes ? `  ${BOLD}${size}${RESET}` : ''),
    );
  }

  const totalSize = folders.reduce((s, f) => s + Math.max(0, f.sizeBytes), 0);
  console.log('');
  if (opts.sizes && totalSize > 0) {
    console.log(`  ${BOLD}Total reclaimable: ${GREEN}${formatBytes(totalSize)}${RESET}`);
  } else {
    console.log(`  ${DIM}Run with --sizes to calculate disk usage.${RESET}`);
  }
  console.log(`  Run ${BOLD}devclean clean ${path.basename(resolvedDir)}${RESET} to move them to Trash.\n`);
}
