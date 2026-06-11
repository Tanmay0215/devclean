#!/usr/bin/env node
import { Command } from 'commander';
import { runScan } from './commands/scan';
import { runClean } from './commands/clean';

const program = new Command();

program
  .name('devclean')
  .description('Remove regenerable dev artifacts — node_modules, .next, caches, build folders')
  .version('1.0.0');

program
  .command('scan [directory]')
  .description('Scan a directory for regenerable artifacts')
  .option('--json', 'Output results as JSON')
  .option('--sizes', 'Calculate disk usage for each folder (slower)')
  .action(async (directory = '.', opts) => {
    await runScan(directory, opts);
  });

program
  .command('clean [directory]')
  .description('Scan and move regenerable artifacts to Trash')
  .option('-y, --yes', 'Skip confirmation prompt')
  .option('-n, --dry-run', 'Show what would be cleaned without doing it')
  .option('--type <type>', 'Only clean a specific folder type (e.g. node_modules)')
  .action(async (directory = '.', opts) => {
    await runClean(directory, opts);
  });

program.parse(process.argv);
