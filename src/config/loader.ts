import fs from 'node:fs';
import path from 'node:path';
import { parse, stringify } from 'yaml';
import type { SkillSyncConfig } from './schema.js';
import { createDefaultConfig } from './defaults.js';
import { getConfigDir, getConfigPath } from '../util/paths.js';

/**
 * Read and parse the config file from the standard config path.
 *
 * If the file does not exist, a default config is returned without writing
 * anything to disk — callers that need a persisted config should call
 * `saveConfig` explicitly.
 *
 * @throws If the file exists but cannot be read or contains invalid YAML.
 */
export async function loadConfig(): Promise<SkillSyncConfig> {
  const configPath = getConfigPath();

  let raw: string;
  try {
    raw = await fs.promises.readFile(configPath, 'utf8');
  } catch (err: unknown) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      return createDefaultConfig();
    }
    throw new Error(`Failed to read config at "${configPath}": ${nodeErr.message}`);
  }

  const parsed = parse(raw) as unknown;
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error(`Config file at "${configPath}" is not a valid YAML object.`);
  }

  return parsed as SkillSyncConfig;
}

/**
 * Persist `config` to disk using an atomic write (temp file → rename).
 *
 * The config directory is created if it does not already exist.
 * The atomic write prevents a partially-written file from being observed by
 * concurrent readers if the process is interrupted mid-write.
 *
 * @throws If the directory cannot be created or the file cannot be written.
 */
export async function saveConfig(config: SkillSyncConfig): Promise<void> {
  const configDir = getConfigDir();
  const configPath = getConfigPath();
  const tempPath = `${configPath}.tmp`;

  await fs.promises.mkdir(configDir, { recursive: true });

  const yaml = stringify(config);
  await fs.promises.writeFile(tempPath, yaml, 'utf8');
  await fs.promises.rename(tempPath, configPath);
}

/**
 * Return `true` if the config file exists on disk, `false` otherwise.
 *
 * Does not throw for ordinary absence — only propagates unexpected I/O errors.
 */
export async function configExists(): Promise<boolean> {
  try {
    await fs.promises.access(getConfigPath(), fs.constants.F_OK);
    return true;
  } catch (err: unknown) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      return false;
    }
    throw new Error(`Failed to check config existence: ${nodeErr.message}`);
  }
}
