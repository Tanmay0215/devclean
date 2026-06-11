import path from 'path';
import readline from 'readline';
import { scan } from '../../src/main/services/scanner.service';
import { formatBytes, calculateSizes } from '../../src/main/services/size.service';
import { trashViaCli } from '../../src/main/utils/trash-cli';
import type { ScannedFolder } from '../../src/shared/types';

const BOLD   = '\x1b[1m';
const RESET  = '\x1b[0m';
const GREEN  = '\x1b[32m';
const RED    = '\x1b[31m';
const DIM    = '\x1b[2m';
const YELLOW = '\x1b[33m';

async function confirm(question: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase().startsWith('y'));
    });
  });
}

export async function runClean(
  targetDir: string,
  opts: { yes?: boolean; dryRun?: boolean; type?: string },
) {
  const resolvedDir = path.resolve(targetDir);
  console.log(`\n${BOLD}DevClean${RESET} scanning ${DIM}${resolvedDir}${RESET}\n`);

  const folders: ScannedFolder[] = [];
  for await (const folder of scan(resolvedDir, {
    onProgress: (p) => process.stdout.write(`\r  Scanning… ${p.found} found  `),
  })) {
    if (opts.type && folder.type !== opts.type) continue;
    folders.push(folder);
  }
  process.stdout.write('\r' + ' '.repeat(40) + '\r');

  if (folders.length === 0) {
    console.log(`${GREEN}✓ Nothing to clean.${RESET}\n`);
    return;
  }

  console.log('  Calculating sizes…');
  await calculateSizes(
    folders.map((f) => ({ id: f.id, path: f.path })),
    (u) => {
      const f = folders.find((x) => x.id === u.id);
      if (f) { f.sizeBytes = u.sizeBytes; f.sizeHuman = u.sizeHuman; }
    },
  );

  const totalSize = folders.reduce((s, f) => s + Math.max(0, f.sizeBytes), 0);
  const safeCount = folders.filter((f) => f.isSafe).length;

  console.log(`\n  ${BOLD}${folders.length}${RESET} folder(s) · ${BOLD}${GREEN}${formatBytes(totalSize)}${RESET} to be freed\n`);

  for (const f of folders) {
    const safe = f.isSafe ? `${GREEN}✓${RESET}` : `${YELLOW}!${RESET}`;
    console.log(`  ${safe} ${DIM}${f.path}${RESET}  ${BOLD}${f.sizeHuman}${RESET}`);
  }

  if (safeCount < folders.length) {
    console.log(
      `\n  ${YELLOW}⚠${RESET}  ${folders.length - safeCount} folder(s) marked with ! — review before cleaning.`,
    );
  }

  if (opts.dryRun) {
    console.log(`\n  ${DIM}Dry run — no files were moved.${RESET}\n`);
    return;
  }

  console.log('');
  const proceed =
    opts.yes || (await confirm(`  Move ${BOLD}${folders.length} folder(s)${RESET} to Trash? [y/N] `));

  if (!proceed) {
    console.log(`\n  ${DIM}Aborted.${RESET}\n`);
    return;
  }

  console.log('');
  let cleaned = 0;
  const failed: Array<{ path: string; error: string }> = [];

  for (const folder of folders) {
    process.stdout.write(`  Trashing ${DIM}${folder.path}${RESET}… `);
    try {
      await trashViaCli(folder.path);
      process.stdout.write(`${GREEN}✓${RESET}\n`);
      cleaned++;
    } catch (err) {
      process.stdout.write(`${RED}✗${RESET}\n`);
      failed.push({ path: folder.path, error: String(err) });
    }
  }

  console.log('');
  console.log(`  ${GREEN}✓ Cleaned ${cleaned} folder(s), freed ~${formatBytes(totalSize)}.${RESET}`);
  if (failed.length > 0) {
    console.log(`  ${RED}✗ ${failed.length} failed:${RESET}`);
    failed.forEach((f) => console.log(`    ${DIM}${f.path}${RESET} — ${f.error}`));
  }
  console.log('');
}
