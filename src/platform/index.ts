export type { PlatformAdapter } from '../config/schema.js';
import { PosixAdapter } from './posix.js';
import { WindowsAdapter } from './windows.js';
import type { PlatformAdapter } from '../config/schema.js';

/**
 * Return the correct `PlatformAdapter` for the current OS.
 *
 * - `darwin` and `linux`: POSIX symlinks via `PosixAdapter`
 * - `win32`: NTFS junctions via `WindowsAdapter`
 *
 * Throws if the platform is unrecognised so callers get a clear error at
 * startup rather than a silent runtime failure.
 */
export function getPlatformAdapter(): PlatformAdapter {
  const platform = process.platform;

  if (platform === 'darwin' || platform === 'linux') {
    return new PosixAdapter();
  }

  if (platform === 'win32') {
    return new WindowsAdapter();
  }

  throw new Error(
    `Unsupported platform: "${platform}". claude-skill-sync supports darwin, linux, and win32.`,
  );
}
