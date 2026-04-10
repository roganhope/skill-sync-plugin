# claude-skill-sync

A cross-platform CLI for managing and syncing Claude Code skills from multiple source directories.

## The Problem

Claude Code discovers skills from `~/.claude/skills/`, but your actual skill files live elsewhere — maybe in a git repo, a shared team folder, or across several places. Keeping `~/.claude/skills/` in sync with your sources means manually creating symlinks, remembering which skills you've enabled, and cleaning up stale links when things move around.

If you work with skills from multiple sources (personal, team, community), there's no built-in way to manage what's active and what isn't.

## What This Does

`claude-skill-sync` bridges the gap between where you organize your skills and where Claude Code expects them:

- **Multiple sources** — point it at as many skill directories as you want
- **Selective sync** — enable or disable individual skills without deleting them
- **Cross-platform** — symlinks on macOS/Linux, directory junctions on Windows
- **Interactive toggle** — TUI checkbox interface for picking which skills are active
- **Automatic cleanup** — removes broken or stale links on every sync
- **Claude Code skill included** — invoke `/sync-skills` directly inside Claude Code

## Install

```bash
npm install -g claude-skill-sync
```

Or run without installing:

```bash
npx claude-skill-sync
```

Or clone and link locally:

```bash
git clone <repo-url>
cd skill-sync-plugin
npm install
npm run build
npm link
```

## Quick Start

### 1. Initialize

```bash
claude-skill-sync init
```

This walks you through setting up your first source directory and destination (defaults to `~/.claude/skills`).

### 2. Sync

```bash
claude-skill-sync sync
```

Discovers all skills from your configured sources, creates links for enabled ones, and cleans up anything stale.

### 3. See What You Have

```bash
claude-skill-sync list
```

```
Name                            Group                  Source    Status    Description
------------------------------  ---------------------  --------  --------  -------------------------------------------
brainstorming                   obra-superpowers       personal  enabled   You MUST use this before any creative work…
systematic-debugging            obra-superpowers       personal  enabled   Use when encountering any bug, test failur…
frontend-design                 claude-plugins-skills  personal  enabled   Create distinctive, production-grade front…
```

## Commands

| Command | What it does |
|---------|-------------|
| `claude-skill-sync` | Sync skills (default action) |
| `claude-skill-sync init` | Interactive first-time setup |
| `claude-skill-sync list` | List all discovered skills with status |
| `claude-skill-sync list --json` | Machine-readable output |
| `claude-skill-sync enable <name>` | Enable a skill |
| `claude-skill-sync disable <name>` | Disable a skill |
| `claude-skill-sync interactive` | TUI checkbox toggler |
| `claude-skill-sync sources add <path>` | Add a source directory |
| `claude-skill-sync sources remove <label>` | Remove a source by label |
| `claude-skill-sync sources list` | Show configured sources |
| `claude-skill-sync status` | Show config and sync state |
| `claude-skill-sync sync --dry-run` | Preview what would change |
| `claude-skill-sync sync --force` | Overwrite conflicting links |

## How Skills Are Organized

The tool expects your source directories to use a two-level structure:

```
your-skills-repo/
  group-a/
    skill-one/
      SKILL.md
    skill-two/
      SKILL.md
  group-b/
    skill-three/
      SKILL.md
```

The group name is used for organization but doesn't appear in `~/.claude/skills/` — skills are linked by their name only (e.g. `~/.claude/skills/skill-one`).

## Config

Stored at `~/.config/claude-skill-sync/config.yaml` (XDG-compliant, `%APPDATA%\claude-skill-sync\config.yaml` on Windows).

```yaml
version: 1
destination: ~/.claude/skills

sources:
  - label: personal
    path: ~/skills
    enabled: true
  - label: team
    path: ~/code/team-skills
    enabled: true

# Only explicitly disabled skills are listed here.
# Everything else is enabled by default.
skills:
  personal/obra-superpowers/brainstorming:
    enabled: false
```

## Using Inside Claude Code

If you install globally (`npm install -g`), the tool auto-installs a `/sync-skills` skill into Claude Code. You can then say things like "sync my skills" or "disable the brainstorming skill" and Claude will run the right commands.

## Platform Support

| OS | Link type | Admin required |
|----|-----------|---------------|
| macOS | Symlinks | No |
| Linux | Symlinks | No |
| Windows | Directory junctions | No |
