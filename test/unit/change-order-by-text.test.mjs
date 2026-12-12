import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read, SITE, SITE_SUB } from './helpers.mjs';
import site from '../../src/_data/site.js';

for (const [root, prefix] of [[SITE, '/'], [SITE_SUB, '/jobchit-site/']]) {
  test(`change order by text at ${prefix} includes the example, resources and two-step signup`, () => {
    const html = read('change-order-by-text/index.html', root);
    const message = html.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)?.[1];
    assert.ok(message);
    for (const detail of ['kitchen ceiling', '$250', '$2,050', '$1,800', '1 day added', 'Reply YES to approve']) {
      assert.ok(message.includes(detail), detail);
    }
    assert.match(html, /Check your contract and the rules/);
    const article = html.match(/<article[^>]*>([\s\S]*?)<\/article>/)[1];
    const links = [...article.matchAll(/href="([^"]+)"/g)].map(([, href]) =>
      new URL(href.replaceAll('&amp;', '&'), site.url));
    for (const path of ['templates/change-order-remodelers/', 'state-rules/california/', 'state-rules/new-york/', 'state-rules/virginia/']) {
      const link = links.find(url => url.pathname === prefix + path);
      assert.ok(link, path);
      assert.equal(link.searchParams.get('utm_campaign'), 'change-order-by-text');
      assert.match(read(path + 'index.html', root), /<h1/);
    }
    assert.match(html, /data-signup="waitlist"/);
    assert.match(html, /name="source" value="change-order-by-text"/);
    assert.match(html, /data-signup-next(?:="")?>[^<]*Submit/);
    assert.ok(html.includes(site.founding));
  });
}
