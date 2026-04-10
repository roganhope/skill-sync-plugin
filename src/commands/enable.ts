import { loadConfig, saveConfig } from '../config/loader.js';
import { discoverSkills } from '../engine/discover.js';
import { logger } from '../util/logger.js';
import type { DiscoveredSkill } from '../config/schema.js';

/**
 * Enable a skill by its short name or qualified name.
 *
 * When the short name matches multiple skills the user is asked to re-run
 * with the fully-qualified name printed in the output.
 *
 * Enabling a skill removes any explicit `SkillState` entry for it, since
 * enabled is the default — this keeps the config file clean.
 *
 * @param name - Short name (e.g. `event-tracking`) or qualified name
 *               (e.g. `my-repo/obra-superpowers/event-tracking`).
 */
export async function enableCommand(name: string): Promise<void> {
  const config = await loadConfig();
  const discovered = await discoverSkills(config.sources);

  const matches = findMatches(name, discovered);

  if (matches.length === 0) {
    logger.error(`No skill found matching "${name}".`);
    logger.info('Run `claude-skill-sync list` to see available skills.');
    return;
  }

  if (matches.length > 1) {
    logger.warn(`"${name}" is ambiguous — it matches ${matches.length} skills:`);
    for (const skill of matches) {
      logger.log(`  ${skill.qualifiedName}`);
    }
    logger.info('\nRe-run with the fully-qualified name to disambiguate.');
    return;
  }

  const skill = matches[0]!;

  // Enabled is the default — remove the explicit override to keep config clean.
  delete config.skills[skill.qualifiedName];

  await saveConfig(config);
  logger.success(`Enabled: ${skill.qualifiedName}`);
  logger.info('Run `claude-skill-sync sync` to apply.');
}

/**
 * Return all discovered skills whose short name or qualified name match `name`.
 */
function findMatches(name: string, skills: DiscoveredSkill[]): DiscoveredSkill[] {
  // Exact qualified-name match takes precedence
  const exact = skills.filter((s) => s.qualifiedName === name);
  if (exact.length > 0) {
    return exact;
  }

  // Fall back to short-name match
  return skills.filter((s) => s.name === name);
}
