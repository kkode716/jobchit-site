import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import site from '../../src/_data/site.js';
import { builtHtml, read, SITE, SITE_SUB } from './helpers.mjs';

const hidden = (html, name) => html.match(new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`))?.[1];
const boxes = (html) => [...html.matchAll(/<form class="signup signup--(\w+)"[\s\S]*?<\/form>/g)].map((m) => ({ kind: m[1], html: m[0] }));
const states = readdirSync(new URL('../../src/state-rules/', import.meta.url)).filter((f) => f.endsWith('.njk')).map((f) => f.replace(/\.njk$/, ''));

// JOB-94: the box can't finish the signup by itself (Tally needs a second press), so every box says so up front and
// carries a hidden "not on the list yet" line with a button that reopens the form.
test('every signup box names the second step and can reopen the form', () => {
  let seen = 0;
  for (const { path, html } of builtHtml()) {
    for (const box of boxes(html)) {
      seen++;
      assert.match(box.html, /<p class="signup__next" data-signup-next>Next, a short form opens\. (You’re on the list|Your download link shows) once you press Submit there\.<\/p>/, `${path}: ${box.kind} box has no next-step line`);
      assert.match(box.html, /<p class="signup__pending" data-signup-pending hidden role="status">[^<]+ <button class="jc-btn" type="button" data-signup-reopen>[^<]+<\/button><\/p>/, `${path}: ${box.kind} box has no reopen line`);
      // The done line stays hidden until Tally confirms.
      assert.match(box.html, /<p class="signup__done" data-signup-done hidden role="status">/, `${path}: done line is not hidden`);
    }
  }
  assert.ok(seen > 50, `only ${seen} boxes found`);
});

// JOB-101: each state rules page carries the inline waitlist box and the founding line right after its first summary.
test('every state rules page has the waitlist box after its summary', () => {
  assert.ok(states.length >= 3);
  for (const root of [SITE, SITE_SUB]) {
    for (const state of states) {
      const html = read(join('state-rules', state, 'index.html'), root);
      const found = boxes(html).filter((b) => b.kind === 'waitlist');
      assert.equal(found.length, 1, `${state}: expected one waitlist box`);
      const box = found[0].html;
      assert.equal(hidden(box, 'source'), `state-${state}`);
      assert.match(hidden(box, 'page'), new RegExp(`/state-rules/${state}/$`));
      assert.ok(box.includes(site.founding.replace(/&/g, '&amp;')) || box.includes(site.founding), `${state}: no founding line`);
      assert.deepEqual([...box.matchAll(/<input [^>]*type="(\w+)"/g)].map((m) => m[1]).filter((t) => t !== 'hidden'), ['email']);
      const summaryEnd = html.indexOf('</ul>', html.indexOf('<ul class="rule__summary">'));
      assert.ok(summaryEnd > 0 && html.indexOf(box) > summaryEnd, `${state}: box is not after the summary`);
      assert.ok(html.indexOf(box) < html.indexOf('<section class="rule__section"'), `${state}: box should come before the quoted sections`);
      assert.ok(html.includes('src="/assets/js/site.js"') || html.includes('/assets/js/site.js'), `${state}: no site.js`);
      assert.doesNotMatch(box, /compliant|legally binding/i);
    }
  }
});
