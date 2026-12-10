import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers.mjs';

// JOB-46 / JOB-47: search copy and extra sections on the two pages closest to page 1.
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'").replace(/\s+/g, ' ').trim();

function faqLd(html) {
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m, 'no JSON-LD');
  const ld = JSON.parse(m[1]);
  assert.equal(ld['@type'], 'FAQPage');
  return ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]);
}

function visibleFaq(html) {
  const dl = html.match(/<dl class="faq tpl-faq">([\s\S]*?)<\/dl>/);
  assert.ok(dl, 'no visible FAQ');
  return [...dl[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [text(m[1]), text(m[2])]);
}

test('electrician change order page has the new title, meta, H1 and sections', () => {
  const html = read('templates/change-order-electricians/index.html');
  assert.ok(html.includes('<title>Electrician Change Order Form &amp; Template (Free PDF, Print) | Jobchit</title>'));
  assert.match(html, /<meta name="description" content="Free electrician change order form and template\. Write the added circuit/);
  assert.ok(html.includes('<h1 id="h1" class="h1">Electrician change order form (free template)</h1>'));
  for (const h of ['When an electrician needs a change order', 'Electrician change order: example wording', 'Questions electricians ask']) {
    assert.ok(html.includes(`>${h}</h2>`), `missing section ${h}`);
  }
  assert.match(html, /Add one 20A kitchen circuit, 12\/2 NM-B/);
  assert.match(html, /href="\/state-rules\/california\/"/);
  assert.match(html, /href="\/state-rules\/virginia\/"/);
  assert.match(html, /Pricing the job first\? <a href="\/templates\/estimate-electricians\/">/);
  // the new sections sit below "How to use it"
  assert.ok(html.indexOf('>How to use it</h2>') < html.indexOf('>When an electrician needs a change order</h2>'));
});

test('HVAC estimate page has the new title, meta, H1 and sections', () => {
  const html = read('templates/estimate-hvac/index.html');
  assert.ok(html.includes('<title>HVAC Estimate Template &amp; Form (Free PDF, Print) | Jobchit</title>'));
  assert.match(html, /<meta name="description" content="Free HVAC estimate template\. Write the system type/);
  assert.ok(html.includes('<h1 id="h1" class="h1">HVAC estimate template (free form)</h1>'));
  for (const h of ['What to put on an HVAC estimate', 'Replacement vs new install: what changes', 'Questions HVAC contractors ask']) {
    assert.ok(html.includes(`>${h}</h2>`), `missing section ${h}`);
  }
  assert.match(html, /<dd>[^<]*<a href="\/templates\/change-order-hvac\/">/);
  assert.match(html, /Customer asking for extra work\? <a href="\/templates\/change-order-hvac\/">/);
  for (const s of ['estimate-plumbers', 'estimate-electricians']) assert.match(html, new RegExp(`href="/templates/${s}/"`));
});

test('FAQ JSON-LD matches the visible FAQ word for word', () => {
  for (const slug of ['change-order-electricians', 'estimate-hvac']) {
    const html = read(`templates/${slug}/index.html`);
    const ld = faqLd(html);
    assert.equal(ld.length, 3, slug);
    assert.deepEqual(ld, visibleFaq(html), slug);
  }
});

test('pages without an FAQ carry no FAQ JSON-LD', () => {
  assert.doesNotMatch(read('templates/estimate-plumbers/index.html'), /FAQPage/);
});

test('home page and template index link both pages with search anchor text', () => {
  const home = read('index.html');
  assert.match(home, /<a href="\/templates\/change-order-electricians\/">electrician change order form<\/a>/);
  assert.match(home, /<a href="\/templates\/estimate-hvac\/">HVAC estimate template<\/a>/);
  const idx = read('templates/index.html');
  const popular = idx.indexOf('class="tpl-popular"');
  assert.ok(popular > 0 && popular < idx.indexOf('class="tpl-list"'), 'popular row must sit above the list');
  const row = idx.slice(popular, idx.indexOf('</ul>', popular));
  assert.match(row, /href="\/templates\/change-order-electricians\/"/);
  assert.match(row, /href="\/templates\/estimate-hvac\/"/);
});

test('state rules pages link the electrician change order form', () => {
  for (const [s, h] of [['california', 'Use it on the job'], ['virginia', 'Forms for your trade']]) {
    const html = read(`state-rules/${s}/index.html`);
    assert.ok(html.includes(`>${h}</h2>`), s);
    assert.match(html, /<a href="\/templates\/change-order-electricians\/">Change order form for electricians<\/a>/, s);
  }
});
