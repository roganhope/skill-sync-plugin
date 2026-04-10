---
name: sync-skills
description: "Use when the user wants to manage, sync, enable, disable, or configure Claude Code skills across source directories"
---

# Sync Skills

Manage Claude Code skill syncing across multiple source repositories.

## When to Use

- User says "sync skills", "update skills", "refresh skills"
- User wants to enable or disable specific skills
- User wants to add a new skill source directory
- User asks about which skills are installed or available

## Commands

Run these via the Bash tool:

| Command | What it does |
|---------|-------------|
| `claude-skill-sync` | Sync all enabled skills |
| `claude-skill-sync init` | First-time setup wizard |
| `claude-skill-sync list` | Show all skills with status |
| `claude-skill-sync list --json` | Machine-readable skill list |
| `claude-skill-sync enable <name>` | Enable a skill |
| `claude-skill-sync disable <name>` | Disable a skill |
| `claude-skill-sync interactive` | TUI checkbox toggler |
| `claude-skill-sync sources add <path>` | Add source directory |
| `claude-skill-sync sources remove <label>` | Remove source |
| `claude-skill-sync sources list` | List sources |
| `claude-skill-sync status` | Show config and state |
| `claude-skill-sync sync --dry-run` | Preview changes |

## First-Time Setup

If no config exists, run `claude-skill-sync init` to interactively configure source directories and destination.

## Config

Config is stored at `~/.config/claude-skill-sync/config.yaml` (XDG-compliant).
Skills are enabled by default — only disabled skills need explicit config entries.
