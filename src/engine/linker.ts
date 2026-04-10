import fs from 'node:fs';
import path from 'node:path';
import type { DiscoveredSkill, LinkResult, PlatformAdapter } from '../config/schema.js';
import { resolveHome } from '../util/paths.js';
import { logger } from '../util/logger.js';

/**
 * Create or verify symlinks (or junctions on Windows) for a set of skills.
 *
 * Collision policy: when two skills share the same `name`, the **first** one
 * encountered wins and a warning is logged for every subsequent duplicate.
 * Order is determined by the order of the `skills` array.
 *
 * Action semantics:
 * - `'created'`  — link did not exist; created successfully.
 * - `'updated'`  — link existed but pointed to the wrong target; recreated.
 * - `'exists'`   — link already points to the correct target; nothing done.
 * - `'skipped'`  — name collision with an earlier skill; link left untouched.
 *
 * @param skills      - Enabled skills to link.
 * @param destination - Destination directory (home-relative paths supported).
 * @param platform    - OS-level adapter for creating/removing links.
 * @param force       - When `true`, update links that point to wrong targets
 *                      even if they already exist. Defaults to `true` because
 *                      callers that do not pass the flag almost always want
 *                      idempotent behaviour.
 */
export async function linkSkills(
  skills: DiscoveredSkill[],
  destination: string,
  platform: PlatformAdapter,
  force = true,
): Promise<LinkResult[]> {
  const resolvedDest = resolveHome(destination);
  await fs.promises.mkdir(resolvedDest, { recursive: true });

  const results: LinkResult[] = [];
  // Track which link names have already been claimed in this run to detect
  // collisions within the provided skills array.
  const claimed = new Map<string, string>(); // name → qualifiedName of winner

  for (const skill of skills) {
    const linkPath = path.join(resolvedDest, skill.name);
    const target = skill.sourcePath;

    // Collision check: if another skill already claimed this name, skip.
    const prior = claimed.get(skill.name);
    if (prior !== undefined) {
      logger.warn(
        `Skill name collision: "${skill.qualifiedName}" and "${prior}" both map to ` +
          `"${skill.name}". Keeping the first; skipping "${skill.qualifiedName}".`,
      );
      results.push({ skill, action: 'skipped', linkPath });
      continue;
    }
    claimed.set(skill.name, skill.qualifiedName);

    const isLink = await platform.isLink(linkPath);

    if (isLink) {
      const currentTarget = await platform.readLink(linkPath);
      if (currentTarget === target) {
        results.push({ skill, action: 'exists', linkPath });
        continue;
      }

      if (!force) {
        // Link exists but points elsewhere, and we're not forcing an update.
        results.push({ skill, action: 'exists', linkPath });
        continue;
      }

      // Stale link — remove and recreate.
      await platform.removeLink(linkPath);
      await platform.createLink(target, linkPath);
      results.push({ skill, action: 'updated', linkPath });
      continue;
    }

    // Check whether a non-link entry is squatting on the path.
    try {
      await fs.promises.lstat(linkPath);
      // Something exists that is not a link — leave it alone and warn.
      logger.warn(
        `Cannot create link at "${linkPath}": a non-link entry already exists. ` +
          `Skipping "${skill.qualifiedName}".`,
      );
      results.push({ skill, action: 'skipped', linkPath });
      continue;
    } catch (err: unknown) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code !== 'ENOENT') {
        throw new Error(`Unexpected error checking "${linkPath}": ${nodeErr.message}`);
      }
      // ENOENT — path is clear, proceed with creation.
    }

    await platform.createLink(target, linkPath);
    results.push({ skill, action: 'created', linkPath });
  }

  return results;
}
