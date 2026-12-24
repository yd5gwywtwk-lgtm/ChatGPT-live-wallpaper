import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {join, resolve} from 'node:path';

const root = resolve(process.argv[2] ?? '.');
const child = spawn(process.execPath, [join(root, 'src', 'preview-server.mjs'), '--no-open'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'inherit'],
});
const exit = once(child, 'exit');
const output = createInterface({input: child.stdout});
const timeout = setTimeout(() => child.kill(), 15_000);

try {
  let baseUrl;
  for await (const line of output) {
    if (line.startsWith('Preview: ')) {
      baseUrl = line.slice('Preview: '.length);
      break;
    }
  }
  assert.ok(baseUrl, 'Preview server did not announce a URL');
  const request = (path, options) => fetch(new URL(path, baseUrl), {
    signal: AbortSignal.timeout(5000),
    ...options,
  });
  const index = await request('/');
  assert.equal(index.status, 200);
  assert.match(await index.text(), /src="preview\.js"/);
  for (const path of ['/preview.css', '/preview.js', '/intro-settings.mjs', '/boot-hud.js',
    '/theme-config.js', '/theme-labels.js', '/theme-styles.js', '/theme.js',
    '/renderer.js', '/wallpaper-reveal.js', '/boot-hud-assets.mjs', '/assets/goku-loop.json',
    '/assets/boot-hud/starfield-boot-bg.jpg']) {
    const response = await request(path, {method: 'HEAD'});
    assert.equal(response.status, 200, path);
  }
  const video = await request('/assets/demo-wallpaper.mp4', {headers: {Range: 'bytes=0-15'}});
  assert.equal(video.status, 206);
  assert.equal(video.headers.get('content-type'), 'video/mp4');
  assert.equal((await video.arrayBuffer()).byteLength, 16);
  assert.equal((await request('/session.json')).status, 404);
  const theme = await request('/theme-settings.json');
  assert.equal(theme.status, 200);
  assert.equal((await theme.json()).version, 1);
  assert.equal((await request('/theme-settings.json', {method:'POST', body:'{}',headers:{'Content-Type':'application/json'}})).status,403);
  assert.equal((await request('/theme-settings.json', {method:'POST', body:'{"version":2}',headers:{'Content-Type':'application/json',Origin:new URL(baseUrl).origin}})).status,400);
  console.log('Preview smoke test passed');
} finally {
  clearTimeout(timeout);
  child.kill();
  await exit;
}
