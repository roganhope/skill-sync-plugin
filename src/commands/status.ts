import chalk from 'chalk';
import { loadConfig, configExists } from '../config/loader.js';
import { discoverSkills } from '../engine/discover.js';
import { filterSkills } from '../engine/filter.js';
import { getConfigPath, resolveHome } from '../util/paths.js';
import { logger } from '../util/logger.js';

/**
 * Print a summary of the current claude-skill-sync installation:
 * config file path, destination, source count, skill counts, and
 * whether the tool has been initialised.
 */
export async function statusCommand(): Promise<void> {
  const configPath = getConfigPath();
  const configured = await configExists();

  if (!configured) {
    logger.warn('claude-skill-sync is not configured.');
    logger.info(`Expected config at: ${configPath}`);
    logger.info('Run `claude-skill-sync init` to get started.');
    return;
  }

  const config = await loadConfig();
  const discovered = await discoverSkills(config.sources);
  const { enabled, disabled } = filterSkills(discovered, config);

  const resolvedDest = resolveHome(config.destination);

  const kw = 20; // key column width

  logger.log(chalk.bold('claude-skill-sync status'));
  logger.log(chalk.dim('─'.repeat(40)));

  row('Config file', configPath, kw);
  row('Destination', resolvedDest, kw);
  row('Sources', String(config.sources.length), kw);
  logger.log('');

  row('Skills discovered', String(discovered.length), kw);
  row('  enabled', chalk.green(String(enabled.length)), kw);
  row('  disabled', chalk.red(String(disabled.length)), kw);

  if (config.sources.length > 0) {
    logger.log('');
    logger.log(chalk.bold('Sources:'));
    for (const source of config.sources) {
      const statusBadge = source.enabled
        ? chalk.green('enabled')
        : chalk.red('disabled');
      logger.log(`  ${chalk.cyan(source.label.padEnd(20))}  ${source.path}  [${statusBadge}]`);
    }
  }

  logger.log('');
}

function row(key: string, value: string, keyWidth: number): void {
  logger.log(`${key.padEnd(keyWidth)}  ${value}`);
}
