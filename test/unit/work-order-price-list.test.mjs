import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { read, SITE } from './helpers.mjs';
import templates from '../../src/_data/templates.js';

// JOB-52 (electrician work order page) and JOB-53 (plumbing flat-rate price list page).
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

function faqLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const ld = blocks.find((b) => b['@type'] === 'FAQPage');
  assert.ok(ld, 'no FAQPage JSON-LD');
  return ld.mainEntity.map((q) => [q.name, text(q.acceptedAnswer.text)]);
}

function visibleFaq(html) {
  const dl = html.match(/<dl class="faq[^"]*">([\s\S]*?)<\/dl>/);
  assert.ok(dl, 'no visible FAQ');
  return [...dl[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [text(m[1]), text(m[2])]);
}

const mainOf = (html) => html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
const sheetOf = (html) => html.match(/<div class="sheet">([\s\S]*?)<div class="tpl-after">/)[1];

const PAGES = {
  'work-order-electricians': {
    name: 'Work order for electricians',
    title: 'Electrician Work Order Template (Free Printable PDF) | Jobchit',
    h1: 'Electrician work order template (free printable)',
    sheetTitle: 'Work order',
    fields: ['Job address', 'Work requested', 'Scope of work', 'Materials', 'Permit no.', 'Inspection', 'Labor hours', 'Customer sign-off'],
    linksBothWays: ['change-order-electricians', 'estimate-electricians'],
  },
  'price-list-plumbers': {
    name: 'Price list for plumbers',
    title: 'Plumbing Price List Template (Free Printable PDF) | Jobchit',
    h1: 'Plumbing price list template (free printable)',
    sheetTitle: 'Price list',
    fields: ['Service', 'Flat price', 'Labor and materials included', 'Trip or service-call fee', 'After-hours rate'],
    linksBothWays: ['estimate-plumbers'],
  },
};

for (const [slug, p] of Object.entries(PAGES)) {
  test(`${slug} is in the template list with a name and summary`, () => {
    const t = templates.find((x) => x.slug === slug);
    assert.ok(t, `${slug} missing from templates.js`);
    assert.equal(t.name, p.name);
    assert.ok(t.summary.length > 40);
  });

  test(`${slug} has its search title, H1, printable sheet and one-page PDF`, () => {
    const html = read(`templates/${slug}/index.html`);
    assert.ok(html.includes(`<title>${p.title.replace(/&/g, '&amp;')}</title>`), 'title');
    assert.match(html, /<meta name="description" content="[^"]{80,160}">/);
    assert.ok(html.includes(`<h1 id="h1" class="h1">${p.h1}</h1>`), 'h1');
    const sheet = sheetOf(html);
    assert.ok(sheet.includes(`<h2 class="sheet__title">${p.sheetTitle}</h2>`));
    for (const f of p.fields) assert.ok(sheet.includes(f), `sheet missing ${f}`);
    assert.match(html, /<p class="sheet__foot">Free template from jobchit\.com\. General information, not legal advice\.<\/p>/);
    assert.ok(html.includes(`href="/templates/${slug}.pdf"`), 'no PDF link');
    const pdf = readFileSync(join(SITE, 'templates', `${slug}.pdf`), 'latin1');
    assert.match(pdf, /\/Type \/Pages\s*\/Count 1\b/, 'PDF not one page');
    assert.match(pdf, /\/MediaBox \[0 0 612 792\]/, 'PDF not US Letter');
  });

  test(`${slug} FAQ JSON-LD matches the visible FAQ word for word`, () => {
    const html = read(`templates/${slug}/index.html`);
    const visible = visibleFaq(html);
    assert.ok(visible.length >= 2);
    assert.deepEqual(faqLd(html), visible);
  });

  for (const other of p.linksBothWays) {
    test(`${slug} and ${other} link to each other outside the sheet`, () => {
      assert.ok(mainOf(read(`templates/${slug}/index.html`)).includes(`href="/templates/${other}/"`), `${slug} -> ${other}`);
      assert.ok(mainOf(read(`templates/${other}/index.html`)).includes(`href="/templates/${slug}/"`), `${other} -> ${slug}`);
    });
  }
}

test('the work order says what it is for and how it differs from an estimate and a change order', () => {
  const t = text(read('templates/work-order-electricians/index.html'));
  assert.match(t, /Work order vs estimate vs change order/);
});

test('the price list shows a filled-in example with prices marked as samples, off the printed sheet', () => {
  const html = read('templates/price-list-plumbers/index.html');
  assert.ok(!/\$\d/.test(sheetOf(html)), 'the printable sheet must stay blank');
  const after = html.slice(html.indexOf('<div class="tpl-after">'));
  const at = after.indexOf('>Example price list</h2>');
  assert.ok(at > 0, 'no example section');
  const example = after.slice(at, after.indexOf('</table>', at));
  assert.ok((example.match(/<tr>/g) || []).length >= 6, 'example needs at least 5 priced rows');
  assert.match(example, /\$\d/);
  assert.match(text(example), /[Ss]ample prices/);
  assert.match(text(read('templates/estimate-plumbers/index.html')), /flat-rate price book/);
});

test('templates index lists both new pages', () => {
  const html = read('templates/index.html');
  for (const slug of Object.keys(PAGES)) assert.ok(html.includes(`href="/templates/${slug}/"`), slug);
});
