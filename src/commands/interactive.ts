import { checkbox, confirm } from '@inquirer/prompts';
import { loadConfig, saveConfig } from '../config/loader.js';
import { discoverSkills } from '../engine/discover.js';
import { filterSkills } from '../engine/filter.js';
import { logger } from '../util/logger.js';
import { syncCommand } from './sync.js';
import type { DiscoveredSkill } from '../config/schema.js';

/**
 * Interactive TUI for toggling skills on/off.
 *
 * Skills are presented in a checkbox list grouped by source label.
 * Currently-enabled skills are pre-checked. On confirmation the config is
 * updated with the diff and the user is optionally prompted to sync.
 */
export async function interactiveCommand(): Promise<void> {
  const config = await loadConfig();
  const discovered = await discoverSkills(config.sources);
  const { enabled } = filterSkills(discovered, config);

  if (discovered.length === 0) {
    logger.warn('No skills discovered. Check your configured sources.');
    return;
  }

  const enabledSet = new Set(enabled.map((s) => s.qualifiedName));

  // Group skills by source label for display
  const bySource = groupBySource(discovered);

  // Build checkbox choices grouped by source
  const choices: Array<
    | { type: 'separator'; separator: string }
    | { name: string; value: string; checked: boolean; description?: string }
  > = [];

  for (const [sourceLabel, skills] of bySource) {
    choices.push({ type: 'separator', separator: `── ${sourceLabel} ──` });
    for (const skill of skills) {
      choices.push({
        name: `${skill.name}  ${skill.frontmatter?.description ? `(${truncate(skill.frontmatter.description, 50)})` : ''}`,
        value: skill.qualifiedName,
        checked: enabledSet.has(skill.qualifiedName),
      });
    }
  }

  let selected: string[];
  try {
    selected = await checkbox({
      message: 'Toggle skills (space to check/uncheck, enter to confirm):',
      choices,
      pageSize: 20,
    });
  } catch {
    // User hit Escape or Ctrl-C
    logger.info('Aborted. No changes saved.');
    return;
  }

  const selectedSet = new Set(selected);

  // Compute diff
  let changedCount = 0;

  for (const skill of discovered) {
    const wasEnabled = enabledSet.has(skill.qualifiedName);
    const nowEnabled = selectedSet.has(skill.qualifiedName);

    if (wasEnabled === nowEnabled) {
      continue;
    }

    changedCount++;

    if (nowEnabled) {
      // Enabled is the default — remove the explicit override
      delete config.skills[skill.qualifiedName];
    } else {
      config.skills[skill.qualifiedName] = { enabled: false };
    }
  }

  if (changedCount === 0) {
    logger.info('No changes made.');
    return;
  }

  await saveConfig(config);
  logger.success(`Saved — ${changedCount} skill(s) changed.`);

  const runSync = await confirm({
    message: 'Sync now to apply changes?',
    default: true,
  });

  if (runSync) {
    logger.log('');
    await syncCommand({});
  }
}

function groupBySource(skills: DiscoveredSkill[]): Map<string, DiscoveredSkill[]> {
  const map = new Map<string, DiscoveredSkill[]>();
  for (const skill of skills) {
    const bucket = map.get(skill.sourceLabel);
    if (bucket) {
      bucket.push(skill);
    } else {
      map.set(skill.sourceLabel, [skill]);
    }
  }
  return map;
}

function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + '\u2026' : s;
}
