import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import templates from '../../src/_data/templates.js';
import site from '../../src/_data/site.js';
import { read, SITE, SITE_SUB } from './helpers.mjs';

// Reads a ZIP into { name: Buffer } from its central directory.
function unzip(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  assert.ok(end >= 0, 'no end of central directory');
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const out = {};
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50, 'bad central directory entry');
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const body = buf.subarray(start, start + size);
    out[name] = method === 8 ? inflateRawSync(body) : body;
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

const hidden = (html, name) => html.match(new RegExp(`<input type="hidden" name="${name}" value="([^"]*)">`))?.[1];
const box = (html, kind) => html.match(new RegExp(`<form class="signup signup--${kind}"[\\s\\S]*?</form>`))?.[0];

test('the form pack has every template as PDF and Word, and each Word file carries its form', () => {
  for (const root of [SITE, SITE_SUB]) {
    const files = unzip(readFileSync(join(root, 'downloads', site.packFile)));
    assert.ok(files['README.txt'], 'README.txt missing');
    for (const { slug } of templates) {
      const pdf = files[`PDF/${slug}.pdf`];
      assert.ok(pdf && pdf.toString('latin1', 0, 5) === '%PDF-', `${slug}.pdf missing from the pack`);
      assert.deepEqual(pdf, readFileSync(join(root, 'templates', `${slug}.pdf`)), `${slug}.pdf differs from the site's PDF`);
      const word = files[`Word/${slug}.docx`];
      assert.ok(word, `${slug}.docx missing from the pack`);
      const parts = unzip(word);
      for (const part of ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/styles.xml']) assert.ok(parts[part], `${slug}.docx has no ${part}`);
      const xml = parts['word/document.xml'].toString('utf8');
      const page = read(`templates/${slug}/index.html`, root);
      const sheet = page.slice(page.indexOf('<div class="sheet">'), page.indexOf('<div class="tpl-after">'));
      const labels = [...sheet.matchAll(/<span class="f__label">([^<]+)<\/span>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
      assert.ok(labels.length > 5, `${slug}: too few labels read from the page`);
      const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      for (const l of labels) assert.ok(xml.includes(esc(l)), `${slug}.docx is missing "${l}"`);
    }
    assert.equal(Object.keys(files).length, templates.length * 2 + 1);
  }
});

test('every template page has the email-only waitlist box under the download buttons and the form pack box', () => {
  for (const { slug } of templates) {
    const html = read(`templates/${slug}/index.html`);
    const actions = html.indexOf('<div class="tpl-actions">');
    const waitlist = box(html, 'waitlist');
    assert.ok(waitlist, `${slug}: no waitlist box`);
    assert.ok(html.indexOf(waitlist) > actions && html.indexOf(waitlist) < html.indexOf('<div class="sheet">'), `${slug}: the waitlist box is not under the download buttons`);
    assert.match(waitlist, /action="https:\/\/tally\.so\/r\/Nqr5NB" method="get"/);
    assert.match(waitlist, /Want to create and send change orders from your phone when Jobchit launches\?/);
    assert.equal(html.match(/data-signup="waitlist"/g)?.length, 1, slug);
    assert.doesNotMatch(waitlist, /name="email"/);
    assert.match(waitlist, /placeholder="you@yourcompany\.com"/);
    assert.match(waitlist, />Join the waitlist<\/button>/);
    assert.match(waitlist, /One email when it’s ready\. No spam, unsubscribe anytime\./);
    assert.equal(hidden(waitlist, 'source'), slug);
    assert.equal(hidden(waitlist, 'page'), `/templates/${slug}/`);
    assert.equal(hidden(waitlist, 'trade') ?? '', slug.replace(/^(change-order|estimate|work-order|price-list)-?/, ''));
    assert.deepEqual([...waitlist.matchAll(/<input [^>]*type="(\w+)"/g)].map((m) => m[1]).filter((t) => t !== 'hidden'), ['email'], `${slug}: the waitlist box should ask for the email only`);

    const pack = box(html, 'formpack');
    assert.ok(pack, `${slug}: no form pack box`);
    assert.equal(hidden(pack, 'source'), 'formpack');
    assert.match(pack, new RegExp(`href="/downloads/${site.packFile}" download data-pack-download`));
    // The single PDF stays a plain link.
    assert.match(html, new RegExp(`<a class="jc-btn" href="/templates/${slug}\\.pdf" download data-download>`));
  }
});

test('the home page and the templates page carry their boxes', () => {
  const home = read('index.html');
  // JOB-85: the hero has its own box (source home-hero) and the waitlist section keeps its box (source home).
  const hero = box(home, 'waitlist');
  assert.equal(hidden(hero, 'source'), 'home-hero');
  assert.ok(home.indexOf(hero) < home.indexOf('<section id="waitlist"'), 'hero box should come first');
  const section = home.slice(home.indexOf('<section id="waitlist"'));
  assert.equal(hidden(box(section, 'waitlist'), 'source'), 'home');
  assert.match(box(section, 'waitlist'), /Get early access to Jobchit, change orders your customer signs on their phone\./);
  const hub = read('templates/index.html');
  assert.equal(hidden(box(hub, 'formpack'), 'source'), 'formpack');
  assert.ok(hub.indexOf(box(hub, 'formpack')) < hub.indexOf('<ul class="tpl-list">'), 'the pack box should come before the list');
});
