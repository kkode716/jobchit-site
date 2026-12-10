import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers.mjs';

// JOB-50 (plumbing estimate as an itemized price list) and JOB-51 (painting estimate as a work order).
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

function bullets(html, heading) {
  const at = html.indexOf(`>${heading}</h2>`);
  assert.ok(at > 0, `no ${heading}`);
  const list = html.slice(at, html.indexOf('</ul>', at));
  return [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
}

const PAGES = {
  'estimate-plumbers': {
    title: 'Plumbing Estimate Form &amp; Price List Template (Free PDF) | Jobchit',
    meta: 'Free plumbing estimate form with itemized line items:',
    h1: 'Plumbing estimate form (itemized price list template)',
    sections: ['Itemize it like a price list', 'Price list vs estimate'],
    list: 'Itemize it like a price list',
    faq: ['How do I price unknowns like old pipe?', 'What if the job changes?'],
    links: ['/templates/change-order-plumbers/', '/templates/estimate-electricians/', '/templates/estimate-hvac/'],
  },
  'estimate-painters': {
    title: 'Painting Estimate Form &amp; Work Order Template (Free PDF) | Jobchit',
    meta: 'Free painting estimate form that doubles as a work order:',
    h1: 'Painting estimate form and work order (free template)',
    sections: ['Estimate vs work order for painters', 'What to write per room'],
    list: 'What to write per room',
    faq: ['How do I handle extra rooms the customer adds?', 'Should I put the paint brand on it?'],
    links: ['/templates/change-order-painters/', '/templates/estimate-plumbers/', '/templates/estimate-electricians/'],
  },
};

for (const [slug, p] of Object.entries(PAGES)) {
  test(`${slug} has the new title, meta, H1 and sections`, () => {
    const html = read(`templates/${slug}/index.html`);
    assert.ok(html.includes(`<title>${p.title}</title>`));
    assert.ok(html.includes(`<meta name="description" content="${p.meta}`));
    assert.ok(html.includes(`<h1 id="h1" class="h1">${p.h1}</h1>`));
    for (const h of p.sections) assert.ok(html.includes(`>${h}</h2>`), `missing ${h}`);
    assert.equal(bullets(html, p.list).length, 5);
    for (const href of p.links) assert.ok(html.includes(`href="${href}"`), `missing link ${href}`);
  });

  test(`${slug} FAQ JSON-LD matches the visible FAQ word for word`, () => {
    const html = read(`templates/${slug}/index.html`);
    assert.ok(html.includes('>FAQ</h2>'));
    const visible = visibleFaq(html);
    assert.deepEqual(visible.map(([q]) => q), p.faq);
    assert.deepEqual(faqLd(html), visible);
  });
}

test('plumbing page says plainly it is not a flat-rate price book', () => {
  assert.match(text(read('templates/estimate-plumbers/index.html')), /not a flat-rate price book/);
});

test('templates index and home FAQ link both lifted pages', () => {
  for (const page of ['templates/index.html', 'index.html']) {
    const html = read(page);
    for (const slug of Object.keys(PAGES)) assert.ok(html.includes(`href="/templates/${slug}/"`), `${page} missing ${slug}`);
  }
});
