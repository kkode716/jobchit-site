import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtHtml, read } from './helpers.mjs';
import site from '../../src/_data/site.js';

// JOB-59 (founding-member line near every waitlist form) and JOB-85 (home page email box on the first phone screen).
const LINE = 'First 50 on the waitlist get a Founding Member rate: $12/mo locked for as long as you stay subscribed (normal price $24/mo when the app launches).';
const flat = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

test('the founding-member line is the board copy, word for word', () => {
  assert.equal(site.founding, LINE);
});

test('the home hero has its own email box with the founding line, ahead of the rest of the page', () => {
  const html = read('index.html');
  const hero = html.slice(html.indexOf('class="band band--home"'), html.indexOf('</section>', html.indexOf('class="band band--home"')));
  assert.match(hero, /<form class="signup signup--waitlist[^"]*"[^>]*data-signup="waitlist"/);
  assert.match(hero, /name="source" value="home-hero"/);
  assert.ok(flat(hero).includes(LINE), 'hero has no founding line');
});

test('ids stay unique on the home page with two waitlist boxes', () => {
  const ids = [...read('index.html').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(dupes, []);
});

test('every page with a waitlist form shows the founding line', () => {
  const pages = builtHtml().filter(({ html }) => /data-signup="waitlist"|id="waitlist"/.test(html));
  assert.ok(pages.length > 30, `only ${pages.length} waitlist pages`);
  for (const { path, html } of pages) assert.ok(flat(html).includes(LINE), `${path} has no founding line`);
  assert.ok(flat(read('pricing/index.html')).includes(LINE), 'pricing page has no founding line');
});

test('no seat counters or urgency next to the offer', () => {
  for (const { path, html } of builtHtml()) {
    assert.doesNotMatch(flat(html), /spots? left|seats? left|filling up|lifetime|forever/i, path);
  }
});
