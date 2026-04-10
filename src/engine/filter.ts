import type { DiscoveredSkill, SkillSyncConfig } from '../config/schema.js';

/** The output shape returned by `filterSkills`. */
export interface FilterResult {
  enabled: DiscoveredSkill[];
  disabled: DiscoveredSkill[];
}

/**
 * Partition `discovered` into enabled and disabled skills based on config state.
 *
 * A skill that has no entry in `config.skills` is considered **enabled** by
 * default, so newly discovered skills are synced automatically unless the user
 * explicitly disables them.
 *
 * @param discovered - The flat array produced by `discoverSkills`.
 * @param config     - The loaded `SkillSyncConfig` used to look up per-skill state.
 * @returns An object with `enabled` and `disabled` arrays.
 */
export function filterSkills(
  discovered: DiscoveredSkill[],
  config: SkillSyncConfig,
): FilterResult {
  const enabled: DiscoveredSkill[] = [];
  const disabled: DiscoveredSkill[] = [];

  for (const skill of discovered) {
    const state = config.skills[skill.qualifiedName];
    // No entry → enabled by default; explicit entry → honour its flag.
    if (state === undefined || state.enabled) {
      enabled.push(skill);
    } else {
      disabled.push(skill);
    }
  }

  return { enabled, disabled };
}
