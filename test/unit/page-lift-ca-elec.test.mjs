import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers.mjs';
import templates from '../../src/_data/templates.js';

const TEMPLATES = templates.map((t) => t.slug);

// JOB-48 (California rules page) and JOB-49 (electrician estimate page): search copy and new sections.
const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

function faqLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const ld = blocks.find((b) => b['@type'] === 'FAQPage');
  assert.ok(ld, 'no FAQPage JSON-LD');
  return ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]);
}

function visibleFaq(html) {
  const dl = html.match(/<dl class="faq[^"]*">([\s\S]*?)<\/dl>/);
  assert.ok(dl, 'no visible FAQ');
  return [...dl[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => [text(m[1]), text(m[2])]);
}

test('California page has the new title, meta and H1', () => {
  const html = read('state-rules/california/index.html');
  assert.ok(html.includes('<title>California Change Order Requirements: B&amp;P Code 7159 &amp; 7159.10, Quoted | Jobchit</title>'));
  assert.match(html, /<meta name="description" content="What California Business and Professions Code sections 7159 and 7159\.10 say about written, signed change orders/);
  assert.ok(html.includes('<h1 id="h1" class="h1">California change orders: what sections 7159 and 7159.10 require</h1>'));
  assert.match(html, /Verified on <time datetime="2026-12-10">December 10, 2026<\/time>/);
});

test('California quick answers sit above the quotes and point to the sections', () => {
  const html = read('state-rules/california/index.html');
  const quick = html.indexOf('>Quick answers</h2>');
  assert.ok(quick > 0, 'no Quick answers');
  assert.ok(quick < html.indexOf('<blockquote'), 'Quick answers must come before the quotes');
  const list = html.slice(quick, html.indexOf('</ul>', quick));
  const items = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(items.length, 4);
  for (const li of items) assert.match(li, /see <a href="#h-7159(-10)?">section 7159(\.10)? below<\/a>\.$/);
  assert.match(list, /\$500/);
  assert.match(list, /\$750/);
  for (const id of ['h-7159', 'h-7159-10']) assert.match(html, new RegExp(`id="${id}"`));
});

test('California FAQ has 3 questions and its JSON-LD matches word for word', () => {
  const html = read('state-rules/california/index.html');
  assert.ok(html.includes('>FAQ</h2>'));
  const visible = visibleFaq(html);
  assert.deepEqual(visible.map(([q]) => q), [
    'Does a change order have to be in writing in California?',
    'When must it be signed?',
    'Does this apply to every job?',
  ]);
  for (const [, a] of visible) assert.ok(a.split(/(?<=[.?!])\s+/).length <= 2, `answer over 2 sentences: ${a}`);
  assert.deepEqual(faqLd(html), visible);
});

test('California "Use it on the job" links 6 to 8 trade change order forms', () => {
  const html = read('state-rules/california/index.html');
  const start = html.indexOf('>Use it on the job</h2>');
  assert.ok(start > 0);
  const sec = html.slice(start, html.indexOf('</ul>', start));
  assert.match(sec, /A free printable form, not legal advice\./);
  const links = [...sec.matchAll(/href="\/templates\/(change-order-[a-z-]+)\/"/g)].map((m) => m[1]);
  assert.ok(links.length >= 6 && links.length <= 8, `got ${links.length}`);
  assert.ok(links.includes('change-order-electricians'));
});

test('home page links the California page with search anchor text', () => {
  assert.match(read('index.html'), /<a href="\/state-rules\/california\/">California change order rules<\/a>/);
});

test('templates index has a State rules box linking California and Virginia', () => {
  const idx = read('templates/index.html');
  const box = idx.indexOf('>State rules</h2>');
  assert.ok(box > 0);
  const sec = idx.slice(box, idx.indexOf('</ul>', box));
  assert.match(sec, /href="\/state-rules\/california\/"/);
  assert.match(sec, /href="\/state-rules\/virginia\/"/);
});

test('every change order page, and no estimate page, carries the California rules line', () => {
  const line = /California contractor\? See the <a href="\/state-rules\/california\/">California rules<\/a>\./;
  for (const slug of TEMPLATES) {
    const html = read(`templates/${slug}/index.html`);
    if (slug.startsWith('change-order')) assert.match(html, line, slug);
    else assert.doesNotMatch(html, line, slug);
  }
});

test('electrician estimate page has the new title, meta, H1 and sections', () => {
  const html = read('templates/estimate-electricians/index.html');
  assert.ok(html.includes('<title>Electrician Estimate Form &amp; Work Order Template (Free PDF) | Jobchit</title>'));
  assert.match(html, /<meta name="description" content="Free electrician estimate form you can also use as a work order: service and panel size/);
  assert.ok(html.includes('<h1 id="h1" class="h1">Electrician estimate form and work order (free template)</h1>'));
  for (const h of ['Estimate vs work order for electricians', 'What to write so the crew knows the job', 'FAQ']) {
    assert.ok(html.includes(`>${h}</h2>`), `missing section ${h}`);
  }
  const crew = html.indexOf('>What to write so the crew knows the job</h2>');
  const bullets = html.slice(crew, html.indexOf('</ul>', crew)).match(/<li>/g) || [];
  assert.equal(bullets.length, 5);
  const vs = html.indexOf('>Estimate vs work order for electricians</h2>');
  assert.match(html.slice(vs, crew), /href="\/templates\/change-order-electricians\/"/);
  assert.ok(html.indexOf('>How to use it</h2>') < vs, 'new sections sit below How to use it');
});

test('electrician estimate FAQ has 2 questions and its JSON-LD matches word for word', () => {
  const html = read('templates/estimate-electricians/index.html');
  const visible = visibleFaq(html);
  assert.deepEqual(visible.map(([q]) => q), ['Can I use this as a work order?', 'What do I do when the customer adds work?']);
  assert.match(html, /<dd>[^<]*<a href="\/templates\/change-order-electricians\/">/);
  assert.deepEqual(faqLd(html), visible);
});

test('home and templates index link the electrician estimate page', () => {
  assert.match(read('index.html'), /<a href="\/templates\/estimate-electricians\/">electrician estimate form<\/a>/);
  const idx = read('templates/index.html');
  const popular = idx.indexOf('class="tpl-popular"');
  const row = idx.slice(popular, idx.indexOf('</ul>', popular));
  assert.match(row, /href="\/templates\/estimate-electricians\/"/);
});
