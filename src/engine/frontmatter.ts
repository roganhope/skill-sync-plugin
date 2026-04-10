import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

/** The subset of SKILL.md frontmatter that the engine cares about. */
interface SkillFrontmatter {
  name: string;
  description: string;
}

/**
 * Read `SKILL.md` from `skillPath` and extract its YAML frontmatter.
 *
 * Frontmatter is expected between the first and second `---` delimiter lines.
 * Returns `undefined` when:
 * - `SKILL.md` does not exist
 * - No frontmatter delimiters are found
 * - The YAML does not contain both `name` and `description` string fields
 *
 * Does not throw on missing files or invalid frontmatter — those are treated
 * as "no frontmatter" conditions and callers should handle accordingly.
 *
 * @param skillPath - Absolute path to the skill directory containing `SKILL.md`.
 */
export async function parseFrontmatter(
  skillPath: string,
): Promise<{ name: string; description: string } | undefined> {
  const skillFile = path.join(skillPath, 'SKILL.md');

  let content: string;
  try {
    content = await fs.promises.readFile(skillFile, 'utf8');
  } catch (err: unknown) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      return undefined;
    }
    throw new Error(`Failed to read "${skillFile}": ${nodeErr.message}`);
  }

  // The frontmatter block must start on the very first line.
  if (!content.startsWith('---')) {
    return undefined;
  }

  const closeIndex = content.indexOf('---', 3);
  if (closeIndex === -1) {
    return undefined;
  }

  const yamlBlock = content.slice(3, closeIndex).trim();
  if (!yamlBlock) {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = parse(yamlBlock);
  } catch {
    return undefined;
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return undefined;
  }

  const fm = parsed as Record<string, unknown>;
  if (typeof fm['name'] !== 'string' || typeof fm['description'] !== 'string') {
    return undefined;
  }

  return { name: fm['name'], description: fm['description'] };
}
