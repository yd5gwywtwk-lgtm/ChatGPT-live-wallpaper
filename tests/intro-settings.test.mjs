import assert from 'node:assert/strict';
import test from 'node:test';
import {parseIntroLanguage} from '../src/intro-settings.mjs';

test('reads Vietnamese with or without a UTF-8 BOM', () => {
  assert.equal(parseIntroLanguage('{"language":"vi"}'), 'vi');
  assert.equal(parseIntroLanguage('\uFEFF{"language":"vi"}'), 'vi');
});

test('defaults to English for missing or unsupported values', () => {
  for (const text of ['{}', 'null', '{"language":"en"}', '{"language":"fr"}', '{"language":"VI"}']) {
    assert.equal(parseIntroLanguage(text), 'en');
  }
});

test('reports invalid JSON so callers can log and apply their fallback', () => {
  assert.throws(() => parseIntroLanguage('{'), SyntaxError);
});
