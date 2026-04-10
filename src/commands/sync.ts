import { loadConfig } from '../config/loader.js';
import { discoverSkills } from '../engine/discover.js';
import { filterSkills } from '../engine/filter.js';
import { linkSkills } from '../engine/linker.js';
import { cleanStaleLinks } from '../engine/cleaner.js';
import { getPlatformAdapter } from '../platform/index.js';
import { resolveHome } from '../util/paths.js';
import { logger } from '../util/logger.js';
import type { LinkResult, CleanResult } from '../config/schema.js';

export interface SyncOptions {
  dryRun?: boolean;
  force?: boolean;
}

/**
 * Core sync command: discovers skills from all configured sources, links
 * enabled skills to the destination, and cleans up stale links.
 *
 * @param options.dryRun - When true, print planned actions without making changes.
 * @param options.force  - When true, overwrite existing links that point elsewhere.
 */
export async function syncCommand(options: SyncOptions = {}): Promise<void> {
  const { dryRun = false, force = false } = options;

  const config = await loadConfig();
  const destination = resolveHome(config.destination);

  const discovered = await discoverSkills(config.sources);
  const { enabled, disabled } = filterSkills(discovered, config);

  if (dryRun) {
    logger.info('Dry run — no changes will be made.\n');

    logger.info(`Destination: ${destination}`);
    logger.info(`Sources:     ${config.sources.length}`);
    logger.info(`Discovered:  ${discovered.length} skills`);
    logger.log('');

    if (enabled.length > 0) {
      logger.info('Would link:');
      for (const skill of enabled) {
        logger.log(`  + ${skill.qualifiedName}  →  ${destination}/${skill.name}`);
      }
    }

    if (disabled.length > 0) {
      logger.warn('\nWould skip (disabled):');
      for (const skill of disabled) {
        logger.log(`  - ${skill.qualifiedName}`);
      }
    }

    return;
  }

  const platform = getPlatformAdapter();

  const linkResults: LinkResult[] = await linkSkills(enabled, destination, platform, force);
  const cleanResults: CleanResult[] = await cleanStaleLinks(destination, enabled, platform);

  // Print link summary
  const created = linkResults.filter((r) => r.action === 'created');
  const updated = linkResults.filter((r) => r.action === 'updated');
  const skipped = linkResults.filter((r) => r.action === 'skipped');
  const existing = linkResults.filter((r) => r.action === 'exists');

  if (created.length > 0) {
    logger.success(`Linked ${created.length} skill(s):`);
    for (const r of created) {
      logger.log(`  + ${r.skill.qualifiedName}`);
    }
  }

  if (updated.length > 0) {
    logger.success(`Updated ${updated.length} link(s):`);
    for (const r of updated) {
      logger.log(`  ~ ${r.skill.qualifiedName}`);
    }
  }

  if (skipped.length > 0) {
    logger.warn(`Skipped ${skipped.length} skill(s) (use --force to overwrite):`);
    for (const r of skipped) {
      logger.log(`  ! ${r.skill.qualifiedName}`);
    }
  }

  if (existing.length > 0) {
    logger.info(`Already up to date: ${existing.length} skill(s)`);
  }

  // Print clean summary
  if (cleanResults.length > 0) {
    logger.warn(`Removed ${cleanResults.length} stale link(s):`);
    for (const r of cleanResults) {
      logger.log(`  x ${r.name}  (${r.reason})`);
    }
  }

  const totalActive = created.length + updated.length + existing.length;
  logger.log('');
  logger.success(
    `Sync complete. ${totalActive} skill(s) active, ${cleanResults.length} removed.`,
  );
}
