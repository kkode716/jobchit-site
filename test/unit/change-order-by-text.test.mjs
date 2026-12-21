import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, SITE, SITE_SUB } from './helpers.mjs';
import site from '../../src/_data/site.js';
import { utm } from '../../src/assets/js/signup.js';

function articleLinks(html) {
  const article = html.match(/<article[^>]*>([\s\S]*?)<\/article>/)[1];
  return [...article.matchAll(/href="([^"]+)"/g)].map(([, href]) =>
    new URL(href.replaceAll('&amp;', '&'), site.url));
}

for (const [root, prefix] of [[SITE, '/'], [SITE_SUB, '/jobchit-site/']]) {
  test(`change order by text at ${prefix} includes the example, resources and two-step signup`, () => {
    const html = read('change-order-by-text/index.html', root);
    const message = html.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)?.[1];
    assert.ok(message);
    for (const detail of ['kitchen ceiling', '$250', '$2,050', '$1,800', '1 day added', 'Reply YES to approve']) {
      assert.ok(message.includes(detail), detail);
    }
    assert.match(html, /Check your contract and the rules/);
    const links = articleLinks(html);
    for (const path of ['templates/change-order-remodelers/', 'state-rules/california/', 'state-rules/new-york/', 'state-rules/virginia/']) {
      const link = links.find(url => url.pathname === prefix + path);
      assert.ok(link, path);
      assert.equal(link.search, '', path);
      assert.match(read(path + 'index.html', root), /<h1/);
    }
    assert.match(html, /data-copy-message/);
    assert.ok(html.includes(`href="${prefix}contact/"`), 'footer links to contact');
    assert.ok(html.includes(`href="${prefix}change-order-by-text/"`), 'footer links to this guide');
    assert.match(html, /data-signup="waitlist"/);
    assert.match(html, /name="source" value="change-order-by-text"/);
    assert.match(html, /data-signup-next(?:="")?>[^<]*Submit/);
    assert.ok(html.includes(site.founding));
  });

  test(`external campaign survives guide to state navigation at ${prefix}`, (t) => {
    const links = articleLinks(read('change-order-by-text/index.html', root));
    const state = links.find(url => url.pathname === prefix + 'state-rules/california/');
    assert.ok(state);
    const campaign = { utm_source: 'reddit', utm_medium: 'social', utm_campaign: 'r-hvac' };
    const guide = new URL(prefix + 'change-order-by-text/', site.url);
    guide.search = new URLSearchParams(campaign).toString();
    const storage = new Map();
    const sessionStorage = {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    };
    for (const [key, value] of Object.entries({ location: guide, sessionStorage })) {
      const original = Object.getOwnPropertyDescriptor(globalThis, key);
      Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
      t.after(() => {
        if (original) Object.defineProperty(globalThis, key, original);
        else delete globalThis[key];
      });
    }
    assert.deepEqual(utm(), campaign);
    globalThis.location = state;
    assert.deepEqual(utm(), campaign);
  });
}
