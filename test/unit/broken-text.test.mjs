import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtHtml, SITE_SUB } from './helpers.mjs';

// Visible text only: drop scripts, styles and tags so code that mentions
// `undefined` doesn't count, but a rendered "[object Object]" does.
const visibleText = (html) => html
  .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ');

for (const [label, root] of [['site', undefined], ['sub-path site', SITE_SUB]]) {
  test(`no built page (${label}) shows [object Object] or undefined`, () => {
    const bad = [];
    for (const { path, html } of builtHtml(root)) {
      const text = visibleText(html);
      if (/object Object/.test(text)) bad.push(`${path}: [object Object]`);
      if (/\bundefined\b/.test(text)) bad.push(`${path}: undefined`);
      if (/\[object Object\]/.test(html)) bad.push(`${path}: [object Object] in markup`);
    }
    assert.deepEqual(bad, []);
  });
}
