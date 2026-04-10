import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getPlatformAdapter } from './platform/index.js';
import { resolveHome } from './util/paths.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(__dirname, '..', 'skill');
const destDir = resolveHome('~/.claude/skills');
const linkPath = path.join(destDir, 'sync-skills');

async function main(): Promise<void> {
  try {
    await fs.mkdir(destDir, { recursive: true });

    // Check if link already exists — skip silently if so.
    try {
      const stat = await fs.lstat(linkPath);
      if (stat.isSymbolicLink()) {
        return;
      }
    } catch {
      // lstat threw ENOENT: the path does not exist, proceed to create.
    }

    const platform = getPlatformAdapter();
    await platform.createLink(skillDir, linkPath);
    console.log('claude-skill-sync: Installed /sync-skills Claude Code skill');
  } catch (err) {
    // Non-fatal: user can manually symlink the skill/ directory.
    console.log('claude-skill-sync: Could not auto-install skill (run manually if needed)');
  }
}

main();
