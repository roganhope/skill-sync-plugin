import { Command } from 'commander';
import { syncCommand } from './commands/sync.js';
import { initCommand } from './commands/init.js';
import { listCommand } from './commands/list.js';
import { enableCommand } from './commands/enable.js';
import { disableCommand } from './commands/disable.js';
import { interactiveCommand } from './commands/interactive.js';
import {
  sourcesListCommand,
  sourcesAddCommand,
  sourcesRemoveCommand,
} from './commands/sources.js';
import { statusCommand } from './commands/status.js';

const program = new Command();

program
  .name('claude-skill-sync')
  .description('Cross-platform CLI for syncing Claude Code skills')
  .version('1.0.0');

// Default action (no subcommand) = sync
program
  .command('sync', { isDefault: true })
  .description('Sync skills from sources to destination')
  .option('--dry-run', 'Preview changes without applying')
  .option('--force', 'Overwrite conflicting links')
  .action((opts: { dryRun?: boolean; force?: boolean }) => syncCommand(opts));

program
  .command('init')
  .description('Interactive first-time setup')
  .action(() => initCommand());

program
  .command('list')
  .description('List all discovered skills')
  .option('--json', 'Output as JSON')
  .action((opts: { json?: boolean }) => listCommand(opts));

program
  .command('enable <name>')
  .description('Enable a skill')
  .action((name: string) => enableCommand(name));

program
  .command('disable <name>')
  .description('Disable a skill')
  .action((name: string) => disableCommand(name));

program
  .command('interactive')
  .description('Interactive TUI for toggling skills')
  .action(() => interactiveCommand());

// sources subcommand with nested sub-subcommands
const sources = program
  .command('sources')
  .description('Manage skill source directories');

sources
  .command('list')
  .description('List configured sources')
  .action(() => sourcesListCommand());

sources
  .command('add <path>')
  .description('Add a source directory')
  .action((p: string) => sourcesAddCommand(p));

sources
  .command('remove <label>')
  .description('Remove a source by label')
  .action((label: string) => sourcesRemoveCommand(label));

program
  .command('status')
  .description('Show current configuration and sync state')
  .action(() => statusCommand());

export { program };
