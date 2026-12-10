import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { read, builtHtml, SITE, SITE_SUB } from './helpers.mjs';
import california from '../../src/_data/california.js';
import newyork from '../../src/_data/newyork.js';
import virginia from '../../src/_data/virginia.js';

// JOB-84: link previews (Open Graph + Twitter card) on every page, BreadcrumbList + Article JSON-LD on the
// state rules pages, and template meta descriptions short enough that search results don't cut them off.
const OG_IMAGE = 'assets/og/jobchit-og.png';
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, attr, key) => {
  const m = html.match(new RegExp(`<meta ${attr}="${key.replace(/[.:]/g, '\\$&')}" content="([^"]*)">`));
  return m ? decode(m[1]) : undefined;
};
const prop = (html, key) => meta(html, 'property', key);
const name = (html, key) => meta(html, 'name', key);
const isHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

test('every built page has Open Graph and Twitter card tags with an absolute https image', () => {
  for (const root of [SITE, SITE_SUB]) {
    const pages = builtHtml(root);
    assert.ok(pages.length > 20, `too few pages in ${root}`);
    for (const { path, html } of pages) {
      const at = `${root === SITE ? '' : '_site-sub/'}${path}`;
      for (const key of ['og:title', 'og:description', 'og:url', 'og:type', 'og:site_name', 'og:image', 'og:image:width', 'og:image:height', 'og:image:alt']) {
        assert.ok(prop(html, key), `${at} is missing ${key}`);
      }
      assert.equal(prop(html, 'og:site_name'), 'Jobchit', `${at} og:site_name`);
      assert.equal(prop(html, 'og:image:width'), '1200', `${at} og:image:width`);
      assert.equal(prop(html, 'og:image:height'), '630', `${at} og:image:height`);
      for (const key of ['og:image', 'og:url']) assert.ok(isHttps(prop(html, key)), `${at} ${key} is not an absolute https URL: ${prop(html, key)}`);
      assert.ok(prop(html, 'og:image').endsWith('/' + OG_IMAGE), `${at} og:image points somewhere else: ${prop(html, 'og:image')}`);
      assert.equal(name(html, 'twitter:card'), 'summary_large_image', `${at} twitter:card`);
      for (const key of ['twitter:title', 'twitter:description']) assert.ok(name(html, key), `${at} is missing ${key}`);
      assert.equal(name(html, 'twitter:image'), prop(html, 'og:image'), `${at} twitter:image differs from og:image`);
      const title = decode(html.match(/<title>([^<]*)<\/title>/)[1]);
      const description = decode(html.match(/<meta name="description" content="([^"]*)">/)[1]);
      assert.equal(prop(html, 'og:title'), title, `${at} og:title differs from <title>`);
      assert.equal(prop(html, 'og:description'), description, `${at} og:description differs from the meta description`);
    }
  }
});

test('og:url and og:image follow the path prefix like the canonical link does', () => {
  const home = read('index.html');
  assert.equal(new URL(prop(home, 'og:url')).pathname, '/');
  assert.equal(new URL(prop(home, 'og:image')).pathname, '/' + OG_IMAGE);
  const sub = read('index.html', SITE_SUB);
  assert.equal(new URL(prop(sub, 'og:url')).pathname, '/jobchit-site/');
  assert.equal(new URL(prop(sub, 'og:image')).pathname, '/jobchit-site/' + OG_IMAGE);
  const rule = read('state-rules/virginia/index.html');
  assert.equal(new URL(prop(rule, 'og:url')).pathname, '/state-rules/virginia/');
  assert.equal(prop(rule, 'og:type'), 'article');
  assert.equal(prop(home, 'og:type'), 'website');
});

test('the preview image is a 1200x630 PNG under 150 KB, copied into both builds', () => {
  for (const root of [SITE, SITE_SUB]) {
    const png = readFileSync(join(root, OG_IMAGE));
    assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'not a PNG');
    assert.equal(png.toString('ascii', 12, 16), 'IHDR');
    assert.equal(png.readUInt32BE(16), 1200, 'width');
    assert.equal(png.readUInt32BE(20), 630, 'height');
    assert.ok(png.length < 150 * 1024, `PNG is ${png.length} bytes`);
  }
});

const RULES = [
  ['california', 'California', california],
  ['new-york', 'New York', newyork],
  ['virginia', 'Virginia', virginia],
];

test('state rules pages carry BreadcrumbList and Article JSON-LD that parse', () => {
  for (const [slug, state, data] of RULES) {
    const html = read(`state-rules/${slug}/index.html`);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const crumbs = blocks.find((b) => b['@type'] === 'BreadcrumbList');
    assert.ok(crumbs, `${slug}: no BreadcrumbList`);
    assert.equal(crumbs['@context'], 'https://schema.org');
    const items = crumbs.itemListElement;
    assert.equal(items.length, 3, `${slug}: breadcrumb length`);
    items.forEach((item, i) => {
      assert.equal(item['@type'], 'ListItem');
      assert.equal(item.position, i + 1);
      assert.ok(isHttps(item.item), `${slug}: breadcrumb ${i + 1} is not an absolute https URL`);
    });
    assert.equal(items[0].name, 'Home');
    assert.equal(new URL(items[0].item).pathname, '/');
    assert.equal(items[2].name, state);
    assert.equal(new URL(items[2].item).pathname, `/state-rules/${slug}/`);

    const article = blocks.find((b) => b['@type'] === 'Article');
    assert.ok(article, `${slug}: no Article`);
    const h1 = decode(html.match(/<h1 id="h1" class="h1">([^<]*)<\/h1>/)[1]);
    assert.equal(article.headline, h1, `${slug}: headline differs from the page heading`);
    assert.equal(article.dateModified, data.verified, `${slug}: dateModified differs from the verified date`);
    assert.ok(html.includes(`<time datetime="${data.verified}">`), `${slug}: verified date not shown on the page`);
    assert.equal(article.author?.['@type'], 'Organization');
    assert.equal(article.author?.name, 'Jobchit');
    assert.equal(article.publisher?.['@type'], 'Organization');
    assert.equal(article.publisher?.name, 'Jobchit');
    assert.equal(new URL(article.url).pathname, `/state-rules/${slug}/`);
    assert.ok(isHttps(article.url));
  }
});

test('every /templates/ page has a meta description of 160 characters or fewer', () => {
  const pages = builtHtml().filter(({ path }) => path.startsWith('templates/'));
  assert.ok(pages.length > 30, 'too few template pages');
  const long = pages
    .map(({ path, html }) => [path, decode(html.match(/<meta name="description" content="([^"]*)">/)[1])])
    .filter(([, d]) => d.length > 160)
    .map(([path, d]) => `${path} (${d.length})`);
  assert.deepEqual(long, []);
});
