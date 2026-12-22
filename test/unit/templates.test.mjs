import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import templates from '../../src/_data/templates.js';
import { read, SITE } from './helpers.mjs';

const TRADES = ['painters', 'flooring', 'decks', 'bathrooms', 'kitchens'];
const SLUGS = ['change-order-remodelers', 'change-order-handymen', 'estimate', ...TRADES.flatMap((t) => [`change-order-${t}`, `estimate-${t}`]), 'change-order-roofing', 'estimate-roofing', 'change-order-electricians', 'estimate-electricians', 'change-order-concrete', 'estimate-concrete', 'change-order-hvac', 'estimate-hvac', 'change-order-plumbers', 'estimate-plumbers', 'change-order-fencing', 'estimate-fencing', 'change-order-tile', 'estimate-tile', 'change-order-siding', 'estimate-siding', 'change-order-landscaping', 'change-order-drywall', 'estimate-drywall', 'change-order-windows-doors', 'estimate-windows-doors', 'change-order-masonry', 'change-order-insulation', 'change-order-gutters', 'work-order-electricians', 'price-list-plumbers'];

test('the template list has a change order and an estimate for each trade', () => {
  assert.deepEqual(templates.map((t) => t.slug).sort(), [...SLUGS].sort());
  for (const t of templates) assert.ok(t.name && t.summary, `${t.slug} needs a name and summary`);
});

test('every template page has the sheet foot, and change orders say when work starts', () => {
  for (const slug of SLUGS) {
    const html = read(`templates/${slug}/index.html`);
    assert.match(html, /<p class="sheet__foot">Free template from jobchit\.com\. General information, not legal advice\.<\/p>/, slug);
    if (slug.startsWith('change-order')) {
      assert.match(html, /sheet__notice/, `${slug} has no start-of-work notice`);
      assert.match(html, /Check with your state licensing board\./, `${slug} lost the state-rules tip`);
    }
  }
});

test('estimate forms with room on the page have one full-width line for what is not included', () => {
  // The other estimate forms have more job fields, and this line would push their print sheet past one page.
  for (const slug of ['estimate', ...TRADES.map((t) => `estimate-${t}`)]) {
    const html = read(`templates/${slug}/index.html`);
    assert.equal(html.split('<div class="f f--wide"><span class="f__label">Not included</span>').length, 2, slug);
  }
});

test('every template PDF is one US Letter page', () => {
  for (const slug of SLUGS) {
    const pdf = readFileSync(join(SITE, 'templates', `${slug}.pdf`), 'latin1');
    assert.match(pdf, /\/Type \/Pages\s*\/Count 1\b/, `${slug}.pdf is not one page`);
    assert.match(pdf, /\/MediaBox \[0 0 612 792\]/, `${slug}.pdf is not US Letter`);
  }
});


test('template search copy says form while page headings stay unchanged', () => {
  for (const { slug, name } of templates) {
    const html = read(`templates/${slug}/index.html`);
    // Search-tuned pages (JOB-46, JOB-47, JOB-49, JOB-50, JOB-51) and the work order and price list pages (JOB-52, JOB-53);
    // their exact copy is checked in page-lift*.test.mjs and work-order-price-list.test.mjs.
    if (['estimate-hvac', 'change-order-electricians', 'estimate-electricians', 'estimate-plumbers', 'estimate-painters', 'work-order-electricians', 'price-list-plumbers'].includes(slug)) continue;
    assert.match(html, /<title>(?:Change order|Estimate) form\b/, `${slug} title needs form`);
    assert.match(html, /<meta name="description" content="[^"<>]*\bform\b/, `${slug} description needs form`);
    assert.ok(html.includes(`<h1 id="h1" class="h1">${name}</h1>`), `${slug} heading changed`);
  }
});

test('the template directory search copy says forms without changing its heading', () => {
  const html = read('templates/index.html');
  assert.match(html, /<title>Free change-order and estimate forms \| Jobchit<\/title>/);
  assert.match(html, /<meta name="description" content="Printable change-order and estimate forms /);
  assert.ok(html.includes('<h1 id="h1" class="h1">Free change-order and estimate templates</h1>'));
});
