import assert from 'node:assert/strict';
import test from 'node:test';
import {isMain, selectMain} from '../src/cdp.mjs';

const page = {type: 'page', url: 'app://-/index.html'};
const withRoute = route => ({...page, url: page.url + '?initialRoute=' + encodeURIComponent(route)});

test('accepts the main window and normal chat routes', () => {
  assert.equal(isMain(page), true);
  assert.equal(isMain(withRoute('/c/123')), true);
});

test('rejects auxiliary windows, foreign origins and invalid URLs', () => {
  for (const route of ['/mini', '/Detached', '/avatar', '/popover', '/notification', '/dictation', '/prewarm', '/space/123']) {
    assert.equal(isMain(withRoute(route)), false, route);
  }
  for (const target of [
    {...page, type: 'worker'},
    {...page, url: 'https://chatgpt.com/index.html'},
    {...page, url: 'app://other/index.html'},
    {...page, url: 'app://-/settings.html'},
    {...page, url: 'invalid URL'},
    null,
  ]) {
    assert.equal(isMain(target), false, JSON.stringify(target));
  }
});

test('selects the first matching window and handles no match', () => {
  const first = withRoute('/c/first');
  assert.equal(selectMain([withRoute('/mini'), first, page]), first);
  assert.equal(selectMain([withRoute('/mini')]), undefined);
});
