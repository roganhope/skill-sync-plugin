import fs from 'node:fs';
import path from 'node:path';
import type { DiscoveredSkill, CleanResult, PlatformAdapter } from '../config/schema.js';
import { resolveHome } from '../util/paths.js';

/**
 * Remove stale, disabled, and orphaned links from the destination directory.
 *
 * Removal rules (applied in order):
 * 1. **Stale** — the link target no longer exists on disk.
 * 2. **Disabled** — the link name matches a skill that is explicitly disabled
 *    (i.e., not in `enabledSkills`, but does appear in a separate disabled
 *    set passed by the caller — callers should pass `filterSkills` output).
 * 3. **Orphaned** — the link name does not correspond to any known skill at all.
 *
 * Non-link entries (regular files, directories) are **never** touched.
 *
 * @param destination    - The destination directory to inspect (supports `~`).
 * @param enabledSkills  - Currently-enabled skills; their names are preserved.
 * @param platform       - OS-level adapter for inspecting and removing links.
 * @param disabledSkills - Currently-disabled skills; used to classify reason.
 *                         Defaults to `[]` when omitted.
 */
export async function cleanStaleLinks(
  destination: string,
  enabledSkills: DiscoveredSkill[],
  platform: PlatformAdapter,
  disabledSkills: DiscoveredSkill[] = [],
): Promise<CleanResult[]> {
  const resolvedDest = resolveHome(destination);

  let entries: fs.Dirent[];
  try {
    entries = await fs.promises.readdir(resolvedDest, { withFileTypes: true });
  } catch (err: unknown) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      // Destination doesn't exist yet — nothing to clean.
      return [];
    }
    throw new Error(`Failed to read destination directory "${resolvedDest}": ${nodeErr.message}`);
  }

  // Build lookup sets for O(1) membership tests.
  const enabledNames = new Set(enabledSkills.map((s) => s.name));
  const disabledNames = new Set(disabledSkills.map((s) => s.name));

  const results: CleanResult[] = [];

  for (const entry of entries) {
    const entryPath = path.join(resolvedDest, entry.name);

    // Never touch non-link entries.
    const isLink = await platform.isLink(entryPath);
    if (!isLink) {
      continue;
    }

    // Skip links that belong to an enabled skill.
    if (enabledNames.has(entry.name)) {
      continue;
    }

    // Determine removal reason.
    let reason: CleanResult['reason'];

    // Check for broken/stale link first (target gone from disk).
    let targetExists = false;
    try {
      const target = await platform.readLink(entryPath);
      await fs.promises.stat(target);
      targetExists = true;
    } catch {
      // readLink failure or stat ENOENT both mean the target is inaccessible.
      targetExists = false;
    }

    if (!targetExists) {
      reason = 'stale';
    } else if (disabledNames.has(entry.name)) {
      reason = 'disabled';
    } else {
      reason = 'orphaned';
    }

    await platform.removeLink(entryPath);
    results.push({ name: entry.name, path: entryPath, reason });
  }

  return results;
}
