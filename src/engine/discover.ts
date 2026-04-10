import fs from 'node:fs';
import path from 'node:path';
import type { SourceEntry, DiscoveredSkill } from '../config/schema.js';
import { resolveHome } from '../util/paths.js';
import { parseFrontmatter } from './frontmatter.js';

/**
 * Scan all enabled sources and build the flat list of discovered skills.
 *
 * Expected directory layout inside each source root:
 * ```
 * <source>/<group>/<skill>/SKILL.md
 * ```
 * Hidden directories (names starting with `.`) are skipped at both levels.
 *
 * @param sources - The `sources` array from the loaded config.
 * @returns A flat array of `DiscoveredSkill` objects across all enabled sources.
 */
export async function discoverSkills(sources: SourceEntry[]): Promise<DiscoveredSkill[]> {
  const results: DiscoveredSkill[] = [];

  for (const source of sources) {
    if (!source.enabled) {
      continue;
    }

    const sourceRoot = resolveHome(source.path);

    let groupEntries: fs.Dirent[];
    try {
      groupEntries = await fs.promises.readdir(sourceRoot, { withFileTypes: true });
    } catch (err: unknown) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code === 'ENOENT' || nodeErr.code === 'ENOTDIR') {
        // Source path doesn't exist or isn't a directory — skip silently.
        continue;
      }
      throw new Error(
        `Failed to read source directory "${sourceRoot}" (label: "${source.label}"): ${nodeErr.message}`,
      );
    }

    for (const groupEntry of groupEntries) {
      if (!groupEntry.isDirectory()) continue;
      if (groupEntry.name.startsWith('.')) continue;

      const groupPath = path.join(sourceRoot, groupEntry.name);

      let skillEntries: fs.Dirent[];
      try {
        skillEntries = await fs.promises.readdir(groupPath, { withFileTypes: true });
      } catch (err: unknown) {
        const nodeErr = err as NodeJS.ErrnoException;
        throw new Error(
          `Failed to read group directory "${groupPath}": ${nodeErr.message}`,
        );
      }

      for (const skillEntry of skillEntries) {
        if (!skillEntry.isDirectory()) continue;
        if (skillEntry.name.startsWith('.')) continue;

        const skillPath = path.join(groupPath, skillEntry.name);
        const qualifiedName = `${source.label}/${groupEntry.name}/${skillEntry.name}`;

        const frontmatter = await parseFrontmatter(skillPath);

        results.push({
          name: skillEntry.name,
          group: groupEntry.name,
          sourcePath: skillPath,
          sourceLabel: source.label,
          qualifiedName,
          frontmatter,
        });
      }
    }
  }

  return results;
}
