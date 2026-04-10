/**
 * Root configuration shape persisted to config.yaml.
 */
export interface SkillSyncConfig {
  version: number;
  /** Absolute (or home-relative) path to the destination skills directory. */
  destination: string;
  sources: SourceEntry[];
  /** Keyed by qualifiedName; stores per-skill opt-in/out state. */
  skills: Record<string, SkillState>;
}

/** A single source directory registered in the config. */
export interface SourceEntry {
  /** Human-readable label used in qualifiedName and UI. */
  label: string;
  /** Absolute or home-relative path to the source root. */
  path: string;
  enabled: boolean;
}

/** Per-skill persistence state. */
export interface SkillState {
  enabled: boolean;
}

/**
 * A skill directory discovered by scanning source paths.
 * The expected layout inside a source root is: `<group>/<name>/SKILL.md`.
 */
export interface DiscoveredSkill {
  /** Basename of the skill directory (e.g. `event-tracking`). */
  name: string;
  /** Parent directory name inside the source root (e.g. `obra-superpowers`). */
  group: string;
  /** Absolute path to the skill directory. */
  sourcePath: string;
  /** The `label` from the source's `SourceEntry`. */
  sourceLabel: string;
  /**
   * Fully-qualified identifier used as the config key and display name.
   * Format: `"<sourceLabel>/<group>/<name>"`.
   */
  qualifiedName: string;
  /** Parsed SKILL.md frontmatter, present when the file exists and is valid. */
  frontmatter?: {
    name: string;
    description: string;
  };
}

/** Outcome of attempting to create or verify a symlink for a skill. */
export interface LinkResult {
  skill: DiscoveredSkill;
  action: 'created' | 'exists' | 'updated' | 'skipped';
  linkPath: string;
}

/** A link that was removed during a clean pass. */
export interface CleanResult {
  name: string;
  path: string;
  reason: 'stale' | 'disabled' | 'orphaned';
}

/**
 * Abstraction over OS-specific filesystem link operations, allowing
 * the sync engine to be tested independently of the platform layer.
 */
export interface PlatformAdapter {
  /**
   * Create a link from `linkPath` pointing to `target`.
   * On POSIX this is a symlink; on Windows this is a junction.
   */
  createLink(target: string, linkPath: string): Promise<void>;

  /** Remove the link at `linkPath`. */
  removeLink(linkPath: string): Promise<void>;

  /** Return `true` if `path` is a symlink or junction. */
  isLink(path: string): Promise<boolean>;

  /** Return the resolved target of the link at `linkPath`. */
  readLink(linkPath: string): Promise<string>;
}
