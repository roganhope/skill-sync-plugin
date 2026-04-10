import { input } from '@inquirer/prompts';
import fs from 'node:fs/promises';
import chalk from 'chalk';
import { loadConfig, saveConfig } from '../config/loader.js';
import { resolveHome } from '../util/paths.js';
import { logger } from '../util/logger.js';
import type { SourceEntry } from '../config/schema.js';

/**
 * Print a formatted table of all configured sources.
 */
export async function sourcesListCommand(): Promise<void> {
  const config = await loadConfig();

  if (config.sources.length === 0) {
    logger.warn('No sources configured. Run `claude-skill-sync init` to add one.');
    return;
  }

  const labelW = Math.max(5, ...config.sources.map((s) => s.label.length));
  const pathW = Math.max(4, ...config.sources.map((s) => s.path.length));

  const header = [
    'Label'.padEnd(labelW),
    'Path'.padEnd(pathW),
    'Status',
  ].join('  ');

  const divider = ['-'.repeat(labelW), '-'.repeat(pathW), '-'.repeat(8)].join('  ');

  logger.log(chalk.bold(header));
  logger.log(chalk.dim(divider));

  for (const source of config.sources) {
    const statusStr = source.enabled
      ? chalk.green('enabled')
      : chalk.red('disabled');

    logger.log(
      [
        chalk.cyan(source.label.padEnd(labelW)),
        source.path.padEnd(pathW),
        statusStr,
      ].join('  '),
    );
  }

  logger.log('');
  logger.info(`${config.sources.length} source(s) configured.`);
}

/**
 * Interactively add a new source directory to the config.
 *
 * @param sourcePath - Filesystem path to the source directory.
 */
export async function sourcesAddCommand(sourcePath: string): Promise<void> {
  const config = await loadConfig();

  const resolvedPath = resolveHome(sourcePath);

  // Validate path exists
  try {
    await fs.access(resolvedPath);
  } catch {
    logger.error(`Path does not exist or is not accessible: ${resolvedPath}`);
    return;
  }

  // Check for duplicate path
  const duplicate = config.sources.find(
    (s) => resolveHome(s.path) === resolvedPath,
  );
  if (duplicate) {
    logger.warn(`Source already configured with label "${duplicate.label}": ${sourcePath}`);
    return;
  }

  const label = await input({
    message: 'Label for this source:',
    default: deriveLabel(sourcePath),
  });

  const trimmedLabel = label.trim() || deriveLabel(sourcePath);

  // Check for duplicate label
  const labelConflict = config.sources.find((s) => s.label === trimmedLabel);
  if (labelConflict) {
    logger.error(
      `A source with label "${trimmedLabel}" already exists (path: ${labelConflict.path}). Choose a different label.`,
    );
    return;
  }

  const newSource: SourceEntry = {
    label: trimmedLabel,
    path: sourcePath,
    enabled: true,
  };

  config.sources.push(newSource);
  await saveConfig(config);

  logger.success(`Source "${trimmedLabel}" added.`);
  logger.info('Run `claude-skill-sync sync` to pick up skills from the new source.');
}

/**
 * Remove a source by its label and prune any related per-skill config entries.
 *
 * @param label - The label of the source to remove.
 */
export async function sourcesRemoveCommand(label: string): Promise<void> {
  const config = await loadConfig();

  const index = config.sources.findIndex((s) => s.label === label);
  if (index === -1) {
    logger.error(`No source found with label "${label}".`);
    logger.info('Run `claude-skill-sync sources list` to see configured sources.');
    return;
  }

  const [removed] = config.sources.splice(index, 1) as [SourceEntry];

  // Remove any per-skill config overrides whose qualifiedName starts with the
  // removed source's label prefix (format: "<label>/...").
  const prefix = `${removed.label}/`;
  let pruned = 0;
  for (const key of Object.keys(config.skills)) {
    if (key.startsWith(prefix)) {
      delete config.skills[key];
      pruned++;
    }
  }

  await saveConfig(config);

  logger.success(`Removed source "${removed.label}" (${removed.path}).`);
  if (pruned > 0) {
    logger.info(`Pruned ${pruned} skill config override(s) for that source.`);
  }
  logger.info('Run `claude-skill-sync sync` to clean up stale links.');
}

function deriveLabel(p: string): string {
  const parts = p.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts[parts.length - 1] ?? 'source';
}
