import fs from 'node:fs';
import { execSync } from 'node:child_process';
import type { PlatformAdapter } from '../config/schema.js';

/**
 * Windows implementation of `PlatformAdapter`.
 *
 * Junctions (`mklink /J`) are used instead of symlinks because they do not
 * require elevated privileges on Windows 10+. Junctions are directory-type
 * reparse points, so removal must use `fs.promises.rm` with `recursive: true`
 * rather than `unlink`.
 */
export class WindowsAdapter implements PlatformAdapter {
  /**
   * Create an NTFS junction at `linkPath` pointing to `target`.
   * Runs `cmd /c mklink /J "<linkPath>" "<target>"` via `execSync`.
   */
  async createLink(target: string, linkPath: string): Promise<void> {
    // Paths are quoted to handle spaces. stdio is piped to suppress cmd output.
    execSync(`cmd /c mklink /J "${linkPath}" "${target}"`, { stdio: 'pipe' });
  }

  /**
   * Remove the junction directory at `linkPath`.
   * `fs.promises.rm` with `recursive: true` is required because junctions
   * appear as directories to the Win32 API.
   */
  async removeLink(linkPath: string): Promise<void> {
    await fs.promises.rm(linkPath, { recursive: true });
  }

  /**
   * Return `true` when `path` is a reparse point (symlink or junction).
   * `lstat` reports junctions as having `isSymbolicLink() === true` when
   * accessed via Node.js on Windows.
   */
  async isLink(path: string): Promise<boolean> {
    try {
      const stat = await fs.promises.lstat(path);
      return stat.isSymbolicLink();
    } catch {
      return false;
    }
  }

  /** Return the target path stored in the junction or symlink at `linkPath`. */
  async readLink(linkPath: string): Promise<string> {
    return fs.promises.readlink(linkPath);
  }
}
