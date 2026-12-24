import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import '../src/theme-config.js';
import '../src/theme-labels.js';
import '../src/theme-styles.js';
import {readThemeSettings,writeThemeSettings,themeSettingsFile} from '../src/theme-settings.mjs';
const {presets,preset,parse,normalize,fields}=globalThis.CGLWThemeConfig;

test('defaults are reversible and preserve the live wallpaper', () => {
  assert.equal(preset().enabled,false);
  assert.equal(preset().wallpaperEnabled,true);
  assert.equal(preset('neon',false).wallpaperEnabled,false);
  assert.equal(preset('neon').composer.border,'animated');
  assert.equal(presets.length,6);
  for(const name of presets) assert.deepEqual(normalize(preset(name)),preset(name));
});

test('theme JSON rejects incompatible schemas, ignores invalid fields, and retains valid changes', () => {
  const raw={version:1,preset:'custom',enabled:true,composer:{opacity:25,blur:99,light:'url(evil)',border:'invalid'},effects:{speed:5},unknown:'value'};
  const result=parse('\uFEFF'+JSON.stringify(raw));
  assert.equal(result.composer.opacity,25);
  assert.equal(result.composer.blur,preset().composer.blur);
  assert.equal(result.composer.light,preset().composer.light);
  assert.equal(result.composer.border,preset().composer.border);
  assert.equal(result.effects.speed,5);
  assert.equal(result.unknown,undefined);
  assert.throws(()=>parse('{"version":2}'));
  assert.throws(()=>parse('null'));
  assert.throws(()=>parse('bad JSON'));
});

test('each field, choice and preset has English and Vietnamese labels', () => {
  const {en,vi}=globalThis.CGLWThemeLabels;
  assert.deepEqual(Object.keys(vi).sort(),Object.keys(en).sort());
  for(const name of presets) assert.ok(en[name]&&vi[name]);
  for(const group of Object.values(fields)) for(const [name,rule] of Object.entries(group)) {
    assert.ok(en[name]&&vi[name],name);
    for(const value of rule.values??[]) assert.ok(en[value]&&vi[value],value);
  }
});

test('theme settings survive disk round trips and invalid files fall back safely', async () => {
  const root=await mkdtemp(join(tmpdir(),'cglw-theme-'));
  try {
    assert.deepEqual(await readThemeSettings(root),preset());
    const settings=preset('warm',false);
    await writeThemeSettings(root,settings);
    assert.deepEqual(await readThemeSettings(root),settings);
    const next=preset('neon');
    await writeThemeSettings(root,next);
    assert.deepEqual(await readThemeSettings(root),next);
    await writeFile(join(root,themeSettingsFile),'{');
    assert.deepEqual(await readThemeSettings(root),preset());
  } finally {await rm(root,{recursive:true,force:true});}
});
