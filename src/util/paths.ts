import os from 'node:os';
import path from 'node:path';

/**
 * Expand a leading `~` to the current user's home directory.
 * On Windows, also expands a leading `%USERPROFILE%` to `os.homedir()`.
 *
 * If the path does not start with either prefix it is returned unchanged.
 */
export function resolveHome(p: string): string {
  if (p.startsWith('~')) {
    return path.join(os.homedir(), p.slice(1));
  }

  if (process.platform === 'win32' && p.toLowerCase().startsWith('%userprofile%')) {
    return path.join(os.homedir(), p.slice('%userprofile%'.length));
  }

  return p;
}

/**
 * Return the XDG-compliant directory used to store claude-skill-sync config.
 *
 * Resolution order:
 * 1. `$XDG_CONFIG_HOME/claude-skill-sync` when the env var is set (all platforms).
 * 2. `%APPDATA%/claude-skill-sync` on Windows.
 * 3. `~/.config/claude-skill-sync` on POSIX.
 */
export function getConfigDir(): string {
  const xdg = process.env['XDG_CONFIG_HOME'];
  if (xdg) {
    return path.join(xdg, 'claude-skill-sync');
  }

  if (process.platform === 'win32') {
    const appData = process.env['APPDATA'];
    if (appData) {
      return path.join(appData, 'claude-skill-sync');
    }
    // Fallback: place next to home dir in case APPDATA is unexpectedly unset.
    return path.join(os.homedir(), 'AppData', 'Roaming', 'claude-skill-sync');
  }

  return path.join(os.homedir(), '.config', 'claude-skill-sync');
}

/**
 * Return the absolute path to the config file.
 * This is always `<getConfigDir()>/config.yaml`.
 */
export function getConfigPath(): string {
  return path.join(getConfigDir(), 'config.yaml');
}
