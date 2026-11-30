import { test } from 'node:test';
import assert from 'node:assert/strict';
import templates from '../../src/_data/templates.js';
import { read } from './helpers.mjs';

// Links inside <main> only, so the nav and footer don't count (the SEO roast's internal-link rule).
const mainLinks = (html) => {
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
  return new Set([...main.matchAll(/href="\/templates\/([a-z-]+)\/"/g)].map((m) => m[1]));
};

test('every template page is linked from at least 3 other template pages', () => {
  const inbound = Object.fromEntries(templates.map((t) => [t.slug, 0]));
  for (const { slug } of templates) {
    for (const target of mainLinks(read(`templates/${slug}/index.html`))) {
      if (target !== slug && target in inbound) inbound[target] += 1;
    }
  }
  for (const [slug, n] of Object.entries(inbound)) assert.ok(n >= 3, `${slug} has ${n} contextual links in`);
});

test('a trade change order and its estimate link to each other', () => {
  const slugs = new Set(templates.map((t) => t.slug));
  for (const { slug } of templates) {
    const m = slug.match(/^change-order-(.+)$/);
    if (!m || !slugs.has(`estimate-${m[1]}`)) continue;
    assert.ok(mainLinks(read(`templates/${slug}/index.html`)).has(`estimate-${m[1]}`), `${slug} doesn't link its estimate`);
    assert.ok(mainLinks(read(`templates/estimate-${m[1]}/index.html`)).has(slug), `estimate-${m[1]} doesn't link ${slug}`);
  }
});

test('related links stay off the printed sheet', () => {
  for (const { slug } of templates) {
    const sheet = read(`templates/${slug}/index.html`).match(/<div class="sheet">[\s\S]*?<div class="tpl-after">/)[0];
    assert.ok(!/href="\/templates\//.test(sheet), `${slug} sheet has template links`);
  }
});
