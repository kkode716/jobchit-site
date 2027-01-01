import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect } from '@playwright/test';
import { test as base, createBdd } from 'playwright-bdd';
import { ORIGINS } from '../../tests/pages.js';
import { stubTally } from '../../tests/tally.js';
import templates from '../../src/_data/templates.js';

// ctx.page is the page every step acts on; "JavaScript is off" swaps it for a page in a no-JS context.
export const test = base.extend({
  preview: async ({}, use) => {
    const directory = mkdtempSync(join(tmpdir(), 'jobchit-preview-bdd-'));
    try { await use({ directory }); }
    finally { rmSync(directory, { recursive: true, force: true }); }
  },
  ctx: async ({ page }, use) => {
    const ctx = { page, contexts: [] };
    await stubTally(page);
    await use(ctx);
    for (const c of ctx.contexts) await c.close();
  },
});
const { Given, When, Then } = createBdd(test);

Given('JavaScript is off', async ({ ctx, browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  ctx.contexts.push(context);
  ctx.page = await context.newPage();
});

Given('I prefer reduced motion', async ({ ctx }) => {
  await ctx.page.emulateMedia({ reducedMotion: 'reduce' });
});

Given('I open {string}', async ({ ctx }, path) => {
  const res = await ctx.page.goto(path);
  expect(res.status()).toBe(200);
});

// Waitlist

When('I choose {string} in the header', async ({ ctx }, name) => {
  await ctx.page.locator('.site-head').getByRole('link', { name }).click();
});

When('I choose {string} at the end of the template', async ({ ctx }, name) => {
  await ctx.page.locator('.tpl-note').getByRole('link', { name }).click();
});

// One-field signup boxes (waitlist and form pack)

const BOX = { 'in the hero': '.hero form.signup--waitlist', 'under the download buttons': '.tpl-actions ~ form.signup--waitlist', 'in the waitlist section': 'section#waitlist form.signup--waitlist', 'for the form pack': 'form.signup--formpack', 'under the calculator': '[data-calc="change"] ~ form.signup--waitlist', 'on the state page': '.rule__body form.signup--waitlist' };

const joinWith = async (ctx, where, email) => {
  const box = ctx.page.locator(BOX[where]);
  await box.getByLabel('Email').fill(email);
  await box.getByRole('button', { name: 'Join the waitlist' }).click();
};
When('I join the waitlist with {string} under the download buttons', ({ ctx }, email) => joinWith(ctx, 'under the download buttons', email));
When('I join the waitlist with {string} in the hero', ({ ctx }, email) => joinWith(ctx, 'in the hero', email));
When('I join the waitlist with {string} in the waitlist section', ({ ctx }, email) => joinWith(ctx, 'in the waitlist section', email));
When('I join the waitlist with {string} under the calculator', ({ ctx }, email) => joinWith(ctx, 'under the calculator', email));
When('I join the waitlist with {string} on the state page', ({ ctx }, email) => joinWith(ctx, 'on the state page', email));

When('I close the Tally form without sending it', async ({ ctx }) => {
  await expect.poll(() => ctx.page.evaluate(() => Boolean(window.__tallyPopup))).toBe(true);
  await ctx.page.evaluate(() => { const p = window.__tallyPopup; window.__tallyPopup = null; p.options.onClose(); });
});

Then('the box says I am not on the list yet', async ({ ctx }) => {
  const line = ctx.page.locator('[data-signup-pending]:visible');
  await expect(line).toHaveCount(1);
  await expect(line).toContainText('You’re not on the list yet');
  await expect(ctx.page.locator('[data-signup-done]:visible')).toHaveCount(0);
});

Then('the box no longer says I am not on the list yet', async ({ ctx }) => {
  await expect(ctx.page.locator('[data-signup-pending]:visible')).toHaveCount(0);
});

When('I choose to finish joining', async ({ ctx }) => {
  await ctx.page.locator('[data-signup-pending]:visible').getByRole('button', { name: 'Finish joining' }).click();
});

// Markup calculator

When('I enter a cost of {string} with a {string} of {string}', async ({ ctx }, cost, mode, pct) => {
  const form = ctx.page.locator('[data-calc="basic"]');
  await form.getByLabel('Your cost ($)').fill(cost);
  await form.getByLabel(mode).check();
  await form.getByLabel('Percent (%)').fill(pct);
});

Then('the price result shows {string} and a margin of {string}', async ({ ctx }, price, margin) => {
  const out = ctx.page.locator('#b-out');
  await expect(out.locator('div', { hasText: 'Price to charge' }).locator('dd')).toHaveText(price);
  await expect(out.locator('div', { hasText: 'Margin' }).locator('dd')).toHaveText(margin);
});

Then('the change-order result shows {string} and a new total of {string}', async ({ ctx }, price, total) => {
  const out = ctx.page.locator('#c-out');
  await expect(out.locator('div', { hasText: 'Change-order price' }).locator('dd')).toHaveText(price);
  await expect(out.locator('div', { hasText: 'New contract total' }).locator('dd')).toHaveText(total);
});

When('I ask for the form pack with {string}', async ({ ctx }, email) => {
  const box = ctx.page.locator(BOX['for the form pack']);
  await box.getByLabel('Email').fill(email);
  await box.getByRole('button', { name: 'Get the form pack' }).click();
});

Then('the Tally form opens over the page with:', async ({ ctx }, table) => {
  await expect.poll(() => ctx.page.evaluate(() => window.__tallyPopup && window.__tallyPopup.id)).toBe('Nqr5NB');
  const fields = await ctx.page.evaluate(() => window.__tallyPopup.options.hiddenFields);
  for (const [key, value] of table.raw()) expect(fields[key], key).toBe(value);
});

When('Tally says the form was sent', async ({ ctx }) => {
  await ctx.page.evaluate(() => window.__tallyPopup.options.onSubmit({}));
});

Then('the box says {string}', async ({ ctx }, text) => {
  await expect(ctx.page.locator('[data-signup-done]:visible')).toContainText(text);
});

Then('I can download the form pack', async ({ ctx }) => {
  const link = ctx.page.locator('form.signup--formpack').getByRole('link', { name: 'Download the form pack (ZIP)' });
  await expect(link).toBeVisible();
  const download = ctx.page.waitForEvent('download');
  await link.click();
  expect((await download).suggestedFilename()).toBe('jobchit-contractor-form-pack.zip');
});

Then('without JavaScript the box opens the Tally form itself', async ({ ctx }) => {
  const box = ctx.page.locator(BOX['under the download buttons']);
  await expect(box).toHaveAttribute('action', 'https://tally.so/r/Nqr5NB');
  await expect(box).toHaveAttribute('method', 'get');
  const email = box.locator('input[type="email"]');
  await expect(email).toBeDisabled();
  await expect(email).toBeHidden();
  await expect(email).not.toHaveAttribute('name');
  await expect(box.locator('label')).toBeHidden();
  await expect(box.locator('input[name="source"]')).toHaveAttribute('value', /\S/);
});

// GoatCounter events: a stand-in counter records every call.

Given('GoatCounter is counting', async ({ ctx }) => {
  await ctx.page.addInitScript(() => { window.__counted = []; window.goatcounter = { count: (o) => window.__counted.push(o) }; });
});

When('I click into the hero email', async ({ ctx }) => {
  await ctx.page.locator(BOX['in the hero']).getByLabel('Email').focus();
});

Then('the hero email box is on the first screen', async ({ ctx }) => {
  const box = ctx.page.locator(BOX['in the hero']);
  for (const el of [box.getByLabel('Email'), box.getByRole('button', { name: 'Join the waitlist' })]) {
    await expect(el).toBeVisible();
    const r = await el.boundingBox();
    expect(r.y + r.height, 'below the first screen').toBeLessThanOrEqual(ctx.page.viewportSize().height);
  }
});

Then('the founding-member line is on the first screen', async ({ ctx }) => {
  const line = ctx.page.locator('.hero').getByText('First 50 on the waitlist get a Founding Member rate', { exact: false });
  await expect(line).toBeVisible();
  const r = await line.boundingBox();
  expect(r.y + r.height, 'below the first screen').toBeLessThanOrEqual(ctx.page.viewportSize().height);
});

Then('without JavaScript the hero box opens the Tally form itself', async ({ ctx }) => {
  const box = ctx.page.locator(BOX['in the hero']);
  await expect(box).toHaveAttribute('action', 'https://tally.so/r/Nqr5NB');
  const email = box.locator('input[type="email"]');
  await expect(email).toBeDisabled();
  await expect(email).toBeHidden();
  await expect(email).not.toHaveAttribute('name');
  await expect(box.locator('label')).toBeHidden();
  await expect(box.locator('input[name="source"]')).toHaveAttribute('value', 'home-hero');
});

When('I click into the waitlist email', async ({ ctx }) => {
  await ctx.page.locator(BOX['under the download buttons']).getByLabel('Email').focus();
});

Then('GoatCounter counted these events:', async ({ ctx }, table) => {
  const path = new URL(ctx.page.url()).pathname;
  for (const [name] of table.raw()) {
    await expect.poll(() => ctx.page.evaluate(() => window.__counted.filter((c) => c.event).map((c) => c.path))).toContain(`${name}${path}`);
  }
});

Then('the waitlist form loads from Tally on this page', async ({ ctx }) => {
  const path = new URL(ctx.page.url()).pathname;
  expect(path).toMatch(/\/templates\//);
  const form = ctx.page.locator('section#waitlist').getByTitle('Join the Jobchit waitlist');
  await expect(form).toHaveAttribute('src', /^https:\/\/tally\.so\/embed\/Nqr5NB\?.*source=/);
  await expect(ctx.page.frameLocator('section#waitlist iframe').getByRole('heading', { name: 'Stub form' })).toBeVisible();
});

When('I download the PDF', async ({ ctx }) => {
  const download = ctx.page.waitForEvent('download');
  await ctx.page.getByRole('link', { name: 'Download PDF' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});

Then('I see where to join the waitlist after the download', async ({ ctx }) => {
  const note = ctx.page.getByRole('status');
  await expect(note).toBeVisible();
  await expect(note.getByRole('link')).toHaveAttribute('href', /\/#waitlist$/);
});

When('I choose {string} on the plan card', async ({ ctx }, name) => {
  await ctx.page.getByRole('article', { name: 'Jobchit' }).getByRole('link', { name }).click();
});

Then('I am at the waitlist section', async ({ ctx }) => {
  await expect(ctx.page).toHaveURL(/\/#waitlist$/);
  const section = ctx.page.locator('section#waitlist');
  await expect(section).toBeInViewport();
  await expect(section.getByTitle('Join the Jobchit waitlist')).toBeVisible();
});

Given('Tally is blocked', async ({ ctx }) => {
  await ctx.page.unroute('https://tally.so/**');
  await ctx.page.route('https://tally.so/**', (route) => route.abort());
});

Then('the waitlist form loads from Tally', async ({ ctx }) => {
  const form = ctx.page.locator('section#waitlist').getByTitle('Join the Jobchit waitlist');
  await expect(form).toHaveAttribute('src', /^https:\/\/tally\.so\/embed\/Nqr5NB\?.*dynamicHeight=1/);
  await expect(ctx.page.frameLocator('section#waitlist iframe').getByRole('heading', { name: 'Stub form' })).toBeVisible();
});

Then('I can open the form on Tally', async ({ ctx }) => {
  await expect(ctx.page.locator('section#waitlist').getByRole('link', { name: 'Open it on Tally' })).toHaveAttribute('href', 'https://tally.so/r/Nqr5NB');
});

const WAITLIST_HREF = /(\/#waitlist|^https:\/\/tally\.so\/r\/Nqr5NB)$/;

Given('I am on a phone', async ({ ctx }) => {
  await ctx.page.setViewportSize({ width: 375, height: 812 });
});

Then('the page has one h1', async ({ ctx }) => {
  await expect(ctx.page.locator('h1')).toHaveCount(1);
});

Then('the header has a waitlist link', async ({ ctx }) => {
  const link = ctx.page.locator('.site-head').getByRole('link', { name: /waitlist/i });
  await expect(link).toBeVisible();
  await expect(link).toBeInViewport();
  await expect(link).toHaveAttribute('href', WAITLIST_HREF);
});

Then('the header shows the {string} link inside the screen', async ({ ctx }, name) => {
  await ctx.page.setViewportSize({ width: 360, height: 740 });
  const link = ctx.page.locator('.site-head').getByRole('link', { name, exact: true });
  await expect(link).toBeVisible();
  const r = await link.boundingBox();
  expect(r.x, 'cut off on the left').toBeGreaterThanOrEqual(0);
  expect(r.x + r.width, 'cut off on the right').toBeLessThanOrEqual(360);
  expect(await ctx.page.evaluate(() => document.documentElement.scrollWidth), 'page scrolls sideways').toBeLessThanOrEqual(360);
});

Then('the header links keep a gap between them on a {int}px screen', async ({ ctx }, width) => {
  await ctx.page.setViewportSize({ width, height: 740 });
  const boxes = await ctx.page.locator('.site-head .nav__links a:visible').evaluateAll((links) => links.map((a) => {
    const r = a.getBoundingClientRect();
    return { name: a.textContent.trim(), left: r.left, right: r.right };
  }));
  expect(boxes.length, 'header links on screen').toBeGreaterThanOrEqual(4);
  for (let i = 1; i < boxes.length; i++) {
    expect(boxes[i].left - boxes[i - 1].right, `${boxes[i - 1].name} touches ${boxes[i].name}`).toBeGreaterThanOrEqual(8);
  }
  expect(boxes.at(-1).right, 'cut off on the right').toBeLessThanOrEqual(width);
});

Then('every header link is one line and easy to tap on a {int}px screen', async ({ ctx }, width) => {
  await ctx.page.setViewportSize({ width, height: 900 });
  const links = await ctx.page.locator('.site-head .nav__links a:visible').evaluateAll((all) => all.map((a) => {
    const range = document.createRange();
    range.selectNodeContents(a);
    const r = a.getBoundingClientRect();
    return { name: a.textContent.trim(), height: r.height, right: r.right, lines: new Set([...range.getClientRects()].map((b) => Math.round(b.top))).size };
  }));
  expect(links.length, 'header links on screen').toBeGreaterThanOrEqual(4);
  for (const l of links) {
    expect(l.height, `${l.name} is too small to tap`).toBeGreaterThanOrEqual(44);
    expect(l.lines, `${l.name} wraps`).toBe(1);
    expect(l.right, `${l.name} is cut off`).toBeLessThanOrEqual(width);
  }
});

Then('the {string} header link is marked {string}', async ({ ctx }, name, value) => {
  await expect(ctx.page.locator('.site-head').getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', value);
});

Then('the page ends with a waitlist link', async ({ ctx }) => {
  const last = ctx.page.locator('main > :last-child');
  const link = last.getByRole('link', { name: /waitlist|open it on tally/i }).first();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', WAITLIST_HREF);
});

Then('the waitlist box sits right under the download buttons', async ({ ctx }) => {
  const box = ctx.page.locator('.tpl-actions + .tpl-cta + form.signup--waitlist');
  await expect(box).toBeVisible();
  await expect(box.getByText('Want to create and send change orders from your phone when Jobchit launches?')).toBeVisible();
  await expect(box.getByRole('button', { name: 'Join the waitlist' })).toBeVisible();
});

// Templates

Then('the template search listings use forms and keep their headings', async ({ request }) => {
  for (const [prefix, origin] of Object.entries(ORIGINS)) {
    for (const { slug, name } of templates) {
      const response = await request.get(`${origin}${prefix}templates/${slug}/`);
      expect(response.status()).toBe(200);
      const html = await response.text();
      // Search-tuned pages (JOB-46, JOB-47, JOB-49, JOB-50, JOB-51) and the JOB-52/JOB-53 pages carry their own title and heading.
      const tuned = {
        'estimate-hvac': ['HVAC Estimate Template &amp; Form (Free PDF, Print) | Jobchit', 'HVAC estimate template (free form)'],
        'change-order-electricians': ['Electrician Change Order Form &amp; Template (Free PDF, Print) | Jobchit', 'Electrician change order form (free template)'],
        'estimate-electricians': ['Electrician Estimate Form &amp; Work Order Template (Free PDF) | Jobchit', 'Electrician estimate form and work order (free template)'],
        'estimate-plumbers': ['Plumbing Estimate Form &amp; Price List Template (Free PDF) | Jobchit', 'Plumbing estimate form (itemized price list template)'],
        'estimate-painters': ['Painting Estimate Form &amp; Work Order Template (Free PDF) | Jobchit', 'Painting estimate form and work order (free template)'],
        'work-order-electricians': ['Electrician Work Order Template (Free Printable PDF) | Jobchit', 'Electrician work order template (free printable)'],
        'price-list-plumbers': ['Plumbing Price List Template (Free Printable PDF) | Jobchit', 'Plumbing price list template (free printable)'],
      }[slug];
      if (tuned) {
        expect(html).toContain(`<title>${tuned[0]}</title>`);
        expect(html).toContain(`<h1 id="h1" class="h1">${tuned[1]}</h1>`);
        continue;
      }
      expect(html, `${prefix}${slug} title`).toMatch(/<title>(?:Change order|Estimate) form\b/);
      expect(html, `${prefix}${slug} description`).toMatch(/<meta name="description" content="[^"<>]*\bform\b/);
      expect(html, `${prefix}${slug} heading`).toContain(`<h1 id="h1" class="h1">${name}</h1>`);
    }
    const directory = await request.get(`${origin}${prefix}templates/`);
    expect(directory.status()).toBe(200);
    const html = await directory.text();
    expect(html).toContain('<title>Free change-order and estimate forms | Jobchit</title>');
    expect(html).toContain('<meta name="description" content="Printable change-order and estimate forms ');
    expect(html).toContain('<h1 id="h1" class="h1">Free change-order and estimate templates</h1>');
  }
});

Then('I see a link to each of these templates:', async ({ ctx }, table) => {
  const names = table.raw().map(([name]) => name);
  for (const name of names) await expect(ctx.page.getByRole('main').getByRole('link', { name, exact: true })).toBeVisible();
  await expect(ctx.page.getByRole('main').locator('.tpl-card__title a')).toHaveCount(names.length);
});

Then('I see the heading {string}', async ({ ctx }, name) => {
  await expect(ctx.page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
});

// The signup boxes are an optional extra; the PDF is a plain link and nothing asks for a password.
Then('the download asks for no sign-in or email', async ({ ctx }) => {
  await expect(ctx.page.getByRole('link', { name: 'Download PDF' })).toHaveAttribute('href', /\/templates\/[a-z-]+\.pdf$/);
  await expect(ctx.page.locator('input[type="password"]')).toHaveCount(0);
  await expect(ctx.page.locator('form:not([data-signup]), input[type="email"]:not(form[data-signup] *)')).toHaveCount(0);
  await expect(ctx.page.getByText(/sign in|log in|sign up/i)).toHaveCount(0);
});

Then('I see a {string} button', async ({ ctx }, name) => {
  await expect(ctx.page.getByRole('button', { name, exact: true })).toBeVisible();
});

Then('I see a {string} link', async ({ ctx }, name) => {
  await expect(ctx.page.getByRole('link', { name, exact: true })).toBeVisible();
});

Then('the {string} link returns a PDF', async ({ ctx }, name) => {
  const href = await ctx.page.getByRole('link', { name, exact: true }).getAttribute('href');
  const res = await ctx.page.request.get(new URL(href, ctx.page.url()).href);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('application/pdf');
  expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-');
});

When('I press {string}', async ({ ctx }, name) => {
  if (name === 'Print') {
    await ctx.page.evaluate(() => {
      window.__printed = 0;
      window.print = () => { window.__printed += 1; };
    });
  }
  await ctx.page.getByRole('button', { name, exact: true }).click();
});

Then('the print dialog opens', async ({ ctx }) => {
  expect(await ctx.page.evaluate(() => window.__printed)).toBe(1);
});

// Requirement page

Then('I see the statute quoted with {string}', async ({ ctx }, text) => {
  await expect(ctx.page.locator('blockquote').filter({ hasText: text })).toHaveCount(1);
});

Then('every quote cites the official source on leginfo.legislature.ca.gov', async ({ ctx }) => {
  const cites = await ctx.page.locator('blockquote').evaluateAll((els) => els.map((el) => el.cite));
  expect(cites.length).toBeGreaterThan(0);
  for (const cite of cites) expect(cite).toMatch(/^https:\/\/leginfo\.legislature\.ca\.gov\/faces\/codes_displaySection\.xhtml\?lawCode=BPC&sectionNum=7159(\.10)?$/);
});

Then('I see a link to the official source', async ({ ctx }) => {
  await expect(ctx.page.locator('main a[href^="https://leginfo.legislature.ca.gov/"]').first()).toBeVisible();
});

Then('every quote cites an official page on {string}', async ({ ctx }, host) => {
  const cites = await ctx.page.locator('blockquote').evaluateAll((els) => els.map((el) => el.cite));
  expect(cites.length).toBeGreaterThan(0);
  for (const cite of cites) expect(new URL(cite).origin).toBe(`https://${host}`);
});

Then('I see a link to the official source on {string}', async ({ ctx }, host) => {
  await expect(ctx.page.locator(`main a[href^="https://${host}/"]`).first()).toBeVisible();
});

Then('I see the date it was last verified', async ({ ctx }) => {
  const line = ctx.page.getByText(/^Verified on /);
  await expect(line).toBeVisible();
  await expect(line.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
});

Then('the page ends with the footer {string}', async ({ ctx }, text) => {
  const last = ctx.page.locator('main article > :last-child');
  await expect(last).toHaveText(text);
  await expect(last).toHaveClass('rule-footer');
});

// Pricing

Then('the {string} button is pressed', async ({ ctx }, name) => {
  await expect(ctx.page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'true');
});

Then('the {string} button is not pressed', async ({ ctx }, name) => {
  await expect(ctx.page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'false');
});

Then('the price shows {string}', async ({ ctx }, price) => {
  await expect(ctx.page.locator('[data-price]')).toHaveText(price);
});

// Motion

// Scrolls from the test side, since page timers don't run with JavaScript off.
When('I scroll to the bottom', async ({ ctx }) => {
  const height = await ctx.page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 400) {
    await ctx.page.mouse.wheel(0, 400);
    await ctx.page.waitForTimeout(50);
  }
});

const toMiddle = (selector) => async ({ ctx }) => {
  await ctx.page.locator(selector).evaluate((el) => el.scrollIntoView({ block: 'center' }));
};
When('I scroll the signature card to the middle of the screen', toMiddle('[data-reveal="sign"]'));
When('I scroll the estimate card to the middle of the screen', toMiddle('[data-reveal="total"]'));

Then('every section is fully visible', async ({ ctx }) => {
  const faded = await ctx.page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
    return [...document.querySelectorAll('main *')]
      .filter((el) => el.hasAttribute('data-wait') || Number(getComputedStyle(el).opacity) < 1)
      .map((el) => el.outerHTML.slice(0, 80));
  });
  expect(faded).toEqual([]);
});

const signatureDrawn = (page) => page.locator('[data-reveal="sign"] .jc-sig__stroke').evaluate((el) => {
  const s = getComputedStyle(el);
  const stamp = el.closest('[data-reveal]').querySelector('.jc-stamp');
  return (s.strokeDasharray === 'none' || parseFloat(s.strokeDashoffset) === 0) && getComputedStyle(stamp).opacity === '1';
});

Then('the signature is drawn', async ({ ctx }) => {
  await expect.poll(() => signatureDrawn(ctx.page), { timeout: 5000 }).toBe(true);
});

Then('the signature is not drawn yet', async ({ ctx }) => {
  expect(await signatureDrawn(ctx.page)).toBe(false);
});

Then('the estimate total reads {string}', async ({ ctx }, total) => {
  await expect(ctx.page.locator('[data-reveal="total"] dd.jc-total__sum')).toHaveText(total, { timeout: 6000 });
});

// Subpath

Given('the site built for {string} is served', async ({ ctx }, prefix) => {
  ctx.prefix = prefix;
  ctx.origin = ORIGINS[prefix];
});

When('I follow every internal link, stylesheet and asset from the home page and the 404 page', async ({ ctx, request }) => {
  const { origin, prefix } = ctx;
  const queue = [origin + prefix, origin + prefix + '404.html'];
  const seen = new Set(queue);
  const html = new Map();
  ctx.problems = [];
  ctx.anchors = [];
  while (queue.length) {
    const url = queue.shift();
    const res = await request.get(url, { maxRedirects: 0 });
    if (res.status() !== 200) { ctx.problems.push(`${res.status()} ${url}`); continue; }
    const type = res.headers()['content-type'] || '';
    if (!type.startsWith('text/html') && !type.startsWith('text/css')) continue;
    const body = await res.text();
    if (type.startsWith('text/html')) html.set(url, body);
    const refs = type.startsWith('text/html')
      ? [...body.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1])
      : [...body.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]);
    for (const ref of refs) {
      const target = new URL(ref.replaceAll('&amp;', '&'), url);
      if (target.origin !== origin) continue;
      if (!target.pathname.startsWith(prefix)) { ctx.problems.push(`outside ${prefix}: ${ref} on ${url}`); continue; }
      if (target.hash) ctx.anchors.push({ page: target.origin + target.pathname, id: target.hash.slice(1), from: url });
      target.hash = '';
      if (!seen.has(target.href)) { seen.add(target.href); queue.push(target.href); }
    }
  }
  ctx.html = html;
});

Then('every one answers 200 and stays under {string}', async ({ ctx }, prefix) => {
  expect(ctx.prefix).toBe(prefix);
  expect(ctx.problems).toEqual([]);
  expect(ctx.html.size).toBeGreaterThanOrEqual(8); // every public page; drafts are linked from nowhere
});

Then('every in-page anchor it points to exists', async ({ ctx }) => {
  const missing = ctx.anchors.filter(({ page, id }) => !ctx.html.get(page)?.includes(`id="${id}"`)).map((a) => `#${a.id} on ${a.page} (from ${a.from})`);
  expect(missing).toEqual([]);
});

// Maintainer CI preview: exercise the actual event-file CLI and its retained proof lifecycle.
Given('I have a clean checkout and an exact uncommitted README change', async ({ preview }) => {
  preview.cwd = join(preview.directory, 'repo');
  execFileSync('git', ['clone', '--quiet', '--no-hardlinks', process.cwd(), preview.cwd]);
  preview.git = (...args) => execFileSync('git', ['-C', preview.cwd, ...args], { encoding: 'utf8' }).trim();
  preview.base = preview.git('rev-parse', 'HEAD');
  const original = readFileSync(join(preview.cwd, 'README.md'), 'utf8');
  preview.expected = original + '\nCI preview maintainer acceptance fixture.\n';
  writeFileSync(join(preview.cwd, 'README.md'), preview.expected);
  const patch = execFileSync('git', ['-C', preview.cwd, 'diff', '--binary', 'HEAD']);
  preview.git('add', '--', 'README.md');
  preview.tree = preview.git('write-tree');
  preview.git('restore', '--staged', '--worktree', '--', 'README.md');
  preview.digest = createHash('sha256').update(patch).digest('hex');
  preview.event = join(preview.directory, 'event.json');
  preview.proof = join(preview.directory, 'proof.json');
  writeFileSync(preview.event, JSON.stringify({ inputs: { base_sha: preview.base, patch_sha256: preview.digest, patch_base64: patch.toString('base64') } }));
  preview.cli = (...args) => spawnSync(process.execPath, [join(process.cwd(), 'scripts/apply-ci-preview.mjs'), ...args], {
    cwd: preview.cwd, encoding: 'utf8', env: { ...process.env, GITHUB_EVENT_PATH: preview.event, JOBCHIT_PREVIEW_EVIDENCE: preview.proof },
  });
});
When('I submit that change through the CI preview event interface', async ({ preview }) => {
  const result = preview.cli();
  expect(result.status, result.stderr).toBe(0);
});
Then('the preview stages exactly that change without creating a commit', async ({ preview }) => {
  expect(preview.git('rev-parse', 'HEAD')).toBe(preview.base);
  expect(preview.git('write-tree')).toBe(preview.tree);
  expect(preview.git('diff', '--cached', '--name-only')).toBe('README.md');
  expect(readFileSync(join(preview.cwd, 'README.md'), 'utf8')).toBe(preview.expected);
});
When('I retain the checked preview identity through the CI preview interface', async ({ preview }) => {
  preview.git('diff', '--cached', '--check');
  const result = preview.cli('--verify');
  expect(result.status, result.stderr).toBe(0);
});
Then('the proof binds the original commit and exact patch and checked source tree', async ({ preview }) => {
  const proof = JSON.parse(readFileSync(preview.proof, 'utf8'));
  expect(proof).toMatchObject({ mode: 'uncommitted_preview', base_sha: preview.base, patch_sha256: preview.digest, tree_sha: preview.tree, changed_paths: ['README.md'], source_tree_unchanged_after_checks: true });
  expect(preview.git('rev-parse', 'HEAD')).toBe(preview.base);
});

Then('the ordinary daily template {string} exists in both builds', async ({ request }, slug) => {
  for (const [prefix, origin] of Object.entries(ORIGINS)) {
    const response = await request.get(`${origin}${prefix}templates/${slug}/`);
    expect(response.status()).toBe(200);
  }
});
