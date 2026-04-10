import { input, confirm } from '@inquirer/prompts';
import fs from 'node:fs/promises';
import { configExists, saveConfig } from '../config/loader.js';
import { createDefaultConfig } from '../config/defaults.js';
import { resolveHome } from '../util/paths.js';
import { logger } from '../util/logger.js';
import { syncCommand } from './sync.js';
import type { SourceEntry } from '../config/schema.js';

/**
 * Interactive setup wizard. Prompts the user for a destination directory and
 * one or more source directories, saves the resulting config, and runs an
 * initial sync.
 */
export async function initCommand(): Promise<void> {
  const alreadyConfigured = await configExists();
  if (alreadyConfigured) {
    const overwrite = await confirm({
      message: 'A config file already exists. Overwrite it?',
      default: false,
    });
    if (!overwrite) {
      logger.info('Aborted. Existing config left unchanged.');
      return;
    }
  }

  logger.info('Welcome to claude-skill-sync setup.\n');

  // --- Destination ---
  const rawDestination = await input({
    message: 'Destination directory for skill links:',
    default: '~/.claude/skills',
  });
  const destination = rawDestination.trim() || '~/.claude/skills';

  // Validate / create destination
  const resolvedDest = resolveHome(destination);
  try {
    await fs.mkdir(resolvedDest, { recursive: true });
  } catch {
    logger.warn(`Could not create destination directory: ${resolvedDest}`);
  }

  // --- Sources ---
  const sources: SourceEntry[] = [];

  let addMore = true;
  while (addMore) {
    const sourcePath = await input({
      message:
        sources.length === 0
          ? 'Path to your first skills source directory:'
          : 'Path to next skills source directory:',
    });

    const trimmedPath = sourcePath.trim();
    if (!trimmedPath) {
      logger.warn('Path cannot be empty. Skipping.');
    } else {
      const resolvedSource = resolveHome(trimmedPath);
      let pathOk = false;
      try {
        await fs.access(resolvedSource);
        pathOk = true;
      } catch {
        logger.warn(`Warning: path does not exist or is not accessible: ${resolvedSource}`);
        const addAnyway = await confirm({
          message: 'Add it anyway?',
          default: false,
        });
        pathOk = addAnyway;
      }

      if (pathOk) {
        const label = await input({
          message: 'Label for this source (used in qualified skill names):',
          default: deriveLabel(trimmedPath),
        });

        sources.push({
          label: label.trim() || deriveLabel(trimmedPath),
          path: trimmedPath,
          enabled: true,
        });

        logger.success(`Added source "${label.trim() || deriveLabel(trimmedPath)}".`);
      }
    }

    if (sources.length > 0) {
      addMore = await confirm({
        message: 'Add another source directory?',
        default: false,
      });
    }
  }

  if (sources.length === 0) {
    logger.error('No sources configured. Aborting init.');
    return;
  }

  // Build and save config
  const defaultConfig = createDefaultConfig();
  const config = {
    ...defaultConfig,
    destination,
    sources,
  };

  await saveConfig(config);
  logger.success('\nConfig saved.');

  // Run initial sync
  const runSync = await confirm({
    message: 'Run an initial sync now?',
    default: true,
  });

  if (runSync) {
    logger.log('');
    await syncCommand({});
  } else {
    logger.info('Skipped. Run `claude-skill-sync sync` whenever you\'re ready.');
  }
}

/**
 * Derive a short label from a directory path by taking the last path segment.
 */
function deriveLabel(p: string): string {
  const parts = p.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts[parts.length - 1] ?? 'source';
}
