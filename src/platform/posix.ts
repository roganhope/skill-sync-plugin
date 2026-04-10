import fs from 'node:fs';
import type { PlatformAdapter } from '../config/schema.js';

/**
 * POSIX (macOS / Linux) implementation of `PlatformAdapter`.
 * Uses native symlinks via `fs.promises`.
 */
export class PosixAdapter implements PlatformAdapter {
  /**
   * Create a symlink at `linkPath` pointing to `target`.
   * The link type is `'dir'` so Windows tooling that inspects the flag
   * behaves correctly if the files are ever processed there; on POSIX the
   * type argument is silently ignored by the kernel.
   */
  async createLink(target: string, linkPath: string): Promise<void> {
    await fs.promises.symlink(target, linkPath, 'dir');
  }

  /** Unlink the symlink at `linkPath`. */
  async removeLink(linkPath: string): Promise<void> {
    await fs.promises.unlink(linkPath);
  }

  /**
   * Return `true` when `path` is a symbolic link.
   * Uses `lstat` (does not follow the link) so broken links are still
   * detected as links.
   */
  async isLink(path: string): Promise<boolean> {
    try {
      const stat = await fs.promises.lstat(path);
      return stat.isSymbolicLink();
    } catch {
      return false;
    }
  }

  /** Return the target path stored inside the symlink at `linkPath`. */
  async readLink(linkPath: string): Promise<string> {
    return fs.promises.readlink(linkPath);
  }
}
