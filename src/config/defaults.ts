import type { SkillSyncConfig } from './schema.js';

/**
 * Construct a fresh default configuration.
 *
 * Returned as a factory function (not a frozen constant) so callers always
 * receive an independent, mutable object — no accidental shared-reference bugs.
 */
export function createDefaultConfig(): SkillSyncConfig {
  return {
    version: 1,
    destination: '~/.claude/skills',
    sources: [],
    skills: {},
  };
}
