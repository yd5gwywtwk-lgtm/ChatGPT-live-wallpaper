import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, cp, rm, writeFile, readFile, truncate, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {maxVideoBytes, readWallpaper} from '../src/wallpaper-file.mjs';
import {wallpaperFiles} from '../src/boot-hud-assets.mjs';

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'Live QA '));
  t.after(() => rm(root, {recursive:true, force:true, maxRetries:5}));
  return root;
}

test('preview accepts JSON with media parameters and retains strict origin and media checks', async t => {
  const root = await fixture(t);
  await cp(join(repo, 'src'), join(root, 'src'), {recursive:true});
  const child = spawn(process.execPath, [join(root, 'src/preview-server.mjs'), '--no-open'], {
    cwd:root, windowsHide:true, stdio:['ignore','pipe','ignore'],
  });
  const finished = once(child, 'exit');
  const timer = setTimeout(() => child.kill(), 15000);
  try {
    const output = createInterface({input:child.stdout});
    const [line] = await once(output,'line');
    const origin = new URL(line.slice('Preview: '.length)).origin;
    assert.equal(new URL(origin).hostname, '127.0.0.1');
    const post = (type, site) => fetch(origin + '/theme-settings.json', {
      method:'POST', body:JSON.stringify({version:1,preset:'glass'}),
      headers:{'Content-Type':type,Origin:site}, signal:AbortSignal.timeout(3000),
    });
    for (const type of ['application/json', 'application/json; charset=utf-8', 'Application/JSON ; charset=UTF-8']) {
      assert.equal((await post(type,origin)).status,200,type);
    }
    for (const type of ['text/plain','application/jsonp','application/x-www-form-urlencoded','text/json']) {
      assert.equal((await post(type,origin)).status,403,type);
    }
    for (const site of ['null',origin+'/other','https://example.invalid']) {
      assert.equal((await post('application/json; charset=utf-8',site)).status,403,site);
    }
  } finally {
    clearTimeout(timer);
    child.kill();
    await finished;
  }
});

test('desktop wallpaper loader accepts the exact limit, falls back on oversize, and never truncates',async t=>{
  const root = await fixture(t);
  await mkdir(join(root,'assets'));
  const [custom,demo] = Object.values(wallpaperFiles).map(file=>join(root,file));
  const sample = Buffer.from([0,1,128,254,255]);
  await writeFile(demo,sample);
  await writeFile(custom,'');
  const read = language=>readWallpaper(root,wallpaperFiles,language);
  assert.equal((await read('en')).videoBase64,sample.toString('base64'));
  await truncate(custom,maxVideoBytes);
  const boundary = await read('en');
  assert.equal(Buffer.from(boundary.videoBase64,'base64').length,maxVideoBytes);
  assert.equal(boundary.videoWarning,undefined);
  await truncate(custom,maxVideoBytes+1);
  const fallback = await read('vi');
  assert.match(fallback.videoWarning,/vượt 8 MiB/);
  assert.equal(fallback.videoBase64,sample.toString('base64'));
  await rm(demo);
  const none = await read('en');
  assert.equal(none.videoBase64,undefined);
  assert.match(none.videoWarning,/exceeds 8 MiB/);
  assert.equal((await stat(custom)).size,maxVideoBytes+1);
});

test('Windows launcher appends small logs and keeps one rotated generation', {skip:process.platform!=='win32'}, async t=>{
  const root=await fixture(t);
  const scripts=join(root,'scripts');
  await mkdir(scripts);
  const launch=join(scripts,'Launch.ps1');
  await cp(join(repo,'scripts/Launch.ps1'),launch);
  const log=join(root,'launcher.log');
  const run=()=>{
    // The mock exits before activation or session access. No Store app is queried.
    const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-Command',
      'function Get-AppxPackage {}; & ./scripts/Launch.ps1 -CheckOnly -Console'],
      {cwd:root,encoding:'utf8',windowsHide:true,timeout:10000});
    assert.equal(r.status,1);
    assert.match(r.stderr.replace(/\s+/g,' '),/Microsoft Store was not found/);
  };
  await writeFile(log,'first\n');
  run();
  assert.match(await readFile(log,'utf8'),/^first\n.*Microsoft Store was not found/);
  await writeFile(log+'.1','older');
  for(const n of [1048576,1048577]){
    await writeFile(log,Buffer.alloc(n,65));
    run();
    assert.equal((await stat(log+'.1')).size,n);
    assert.ok((await stat(log)).size<1024);
    assert.match(await readFile(log,'utf8'),/Microsoft Store was not found/);
  }
});
