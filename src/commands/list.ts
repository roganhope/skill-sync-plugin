import chalk from 'chalk';
import { loadConfig } from '../config/loader.js';
import { discoverSkills } from '../engine/discover.js';
import { filterSkills } from '../engine/filter.js';
import { logger } from '../util/logger.js';
import type { DiscoveredSkill } from '../config/schema.js';

export interface ListOptions {
  json?: boolean;
}

interface SkillRow {
  name: string;
  group: string;
  source: string;
  status: 'enabled' | 'disabled';
  description: string;
}

const DESC_MAX = 60;

/**
 * List all discovered skills with their enabled/disabled status.
 *
 * @param options.json - Emit a JSON array to stdout instead of a formatted table.
 */
export async function listCommand(options: ListOptions = {}): Promise<void> {
  const config = await loadConfig();
  const discovered = await discoverSkills(config.sources);
  const { enabled, disabled } = filterSkills(discovered, config);

  const rows: SkillRow[] = [
    ...enabled.map((s) => toRow(s, 'enabled')),
    ...disabled.map((s) => toRow(s, 'disabled')),
  ];

  if (options.json) {
    process.stdout.write(JSON.stringify(rows, null, 2) + '\n');
    return;
  }

  if (rows.length === 0) {
    logger.warn('No skills discovered. Check your configured sources.');
    return;
  }

  // Column widths — computed from data so the table auto-sizes
  const nameW = Math.max(4, ...rows.map((r) => r.name.length));
  const groupW = Math.max(5, ...rows.map((r) => r.group.length));
  const sourceW = Math.max(6, ...rows.map((r) => r.source.length));
  const statusW = 8; // 'enabled' / 'disabled'

  const header = [
    'Name'.padEnd(nameW),
    'Group'.padEnd(groupW),
    'Source'.padEnd(sourceW),
    'Status'.padEnd(statusW),
    'Description',
  ].join('  ');

  const divider = [
    '-'.repeat(nameW),
    '-'.repeat(groupW),
    '-'.repeat(sourceW),
    '-'.repeat(statusW),
    '-'.repeat(DESC_MAX),
  ].join('  ');

  logger.log(chalk.bold(header));
  logger.log(chalk.dim(divider));

  for (const row of rows) {
    const statusStr =
      row.status === 'enabled'
        ? chalk.green('enabled'.padEnd(statusW))
        : chalk.red('disabled'.padEnd(statusW));

    const line = [
      row.name.padEnd(nameW),
      chalk.dim(row.group.padEnd(groupW)),
      chalk.cyan(row.source.padEnd(sourceW)),
      statusStr,
      chalk.dim(row.description),
    ].join('  ');

    logger.log(line);
  }

  logger.log('');
  logger.info(
    `${enabled.length} enabled, ${disabled.length} disabled (${rows.length} total)`,
  );
}

function toRow(skill: DiscoveredSkill, status: 'enabled' | 'disabled'): SkillRow {
  const rawDesc = skill.frontmatter?.description ?? '';
  const description =
    rawDesc.length > DESC_MAX ? rawDesc.slice(0, DESC_MAX - 1) + '\u2026' : rawDesc;

  return {
    name: skill.name,
    group: skill.group,
    source: skill.sourceLabel,
    status,
    description,
  };
}
