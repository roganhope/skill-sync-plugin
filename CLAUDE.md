# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run build       # Compile TypeScript to dist/
npm run dev         # Watch mode compilation
npm run test        # Run tests once (vitest)
npm run test:watch  # Run tests in watch mode
```

There are currently no test files — vitest is configured (`vitest.config` defaults apply) but the `test/` directory is excluded from `tsconfig.json`. New tests go in `test/`.

To run the CLI locally after building:
```bash
node dist/bin/claude-skill-sync.js [command]
```

## Architecture

The project is a cross-platform CLI that syncs Claude Code skills by creating symlinks (POSIX) or NTFS junctions (Windows) from a destination directory (`~/.claude/skills`) to skill directories discovered across one or more source roots.

### Sync pipeline (`src/commands/sync.ts`)

The `syncCommand` orchestrates the full pipeline in order:
1. `loadConfig()` — reads `~/.config/claude-skill-sync/config.yaml`
2. `discoverSkills(sources)` — scans source dirs for `<group>/<skill>/SKILL.md`
3. `filterSkills(discovered, config)` — splits into `enabled`/`disabled` (skills absent from config are **enabled by default**)
4. `linkSkills(enabled, destination, platform)` — creates/updates links; first-seen wins on name collision
5. `cleanStaleLinks(destination, enabled, platform)` — removes stale, disabled, and orphaned links

### Key types (`src/config/schema.ts`)

All domain types are defined here:
- `SkillSyncConfig` — the config file shape
- `DiscoveredSkill` — includes `qualifiedName` (`<sourceLabel>/<group>/<name>`) used as the config key and display identifier
- `PlatformAdapter` — interface that abstracts `createLink`/`removeLink`/`isLink`/`readLink`

### Platform layer (`src/platform/`)

`getPlatformAdapter()` returns `PosixAdapter` (symlinks) on darwin/linux or `WindowsAdapter` (junctions) on win32. All engine functions accept a `PlatformAdapter` so they can be tested with a mock.

### Config (`src/config/`)

- Path: `~/.config/claude-skill-sync/config.yaml` (honours `$XDG_CONFIG_HOME` and `%APPDATA%` on Windows)
- `saveConfig` uses an atomic temp-file rename to prevent partial writes
- Missing config file returns `createDefaultConfig()` without writing to disk

### Skill directory layout

Sources are scanned two levels deep:
```
<source-root>/<group>/<skill-name>/SKILL.md
```
Hidden directories (`.`-prefixed) are skipped at both levels. `parseFrontmatter` extracts `name` and `description` from SKILL.md YAML frontmatter; missing/invalid frontmatter is silently ignored.

### Bundled skill (`skill/SKILL.md`)

The `skill/` directory is a Claude Code skill that gets self-installed on `npm install` via `src/postinstall.ts`, which symlinks `skill/` to `~/.claude/skills/sync-skills`. This exposes the `sync-skills` skill to Claude Code in the user's environment.
