import {readFile, writeFile, rename, unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import './theme-config.js';

const {parse, preset, normalize} = globalThis.CGLWThemeConfig;
export const themeSettingsFile = 'theme-settings.json';
export async function readThemeSettings(root) {
  try {
    return parse(await readFile(join(root, themeSettingsFile), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Cannot read theme-settings.json; using defaults:', error.message);
    return preset();
  }
}
export async function writeThemeSettings(root, settings) {
  const path = join(root, themeSettingsFile);
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(normalize(settings), null, 2) + '\n', 'utf8');
    await rename(temporary, path);
  } finally {
    await unlink(temporary).catch(() => {});
  }
}
