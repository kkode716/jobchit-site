import { HtmlBasePlugin } from '@11ty/eleventy';

export default function (eleventyConfig) {
  // Rewrites every root-relative href and src in the HTML output to sit under PATH_PREFIX.
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });

  // Draft pages (front matter `draft: true`) build locally for review but stay out of the nav, the sitemap and search,
  // and a publish build (PUBLISH=1, the Pages workflow) leaves them out entirely until the founder approves them (D19).
  if (process.env.PUBLISH) eleventyConfig.addPreprocessor('drafts', '*', (data) => (data.draft ? false : undefined));
  eleventyConfig.addFilter('live', (pages) => pages.filter((p) => !p.data.draft));
  eleventyConfig.addCollection('sitemap', (api) =>
    api.getAll().filter((p) => p.outputPath?.endsWith('.html') && !p.data.draft && !p.data.noindex),
  );
  // Related forms for a template page: the other kind of form for the same trade, then every other form of the same kind.
  // Built from src/_data/templates.js, so a new template links in and out without touching any page.
  // Kinds of form. A change order pairs with the same trade's estimate; an estimate, work order or
  // price list pairs as below. "More free forms" lists change orders on change-order pages and every
  // other kind (estimates, work orders, price lists) on the rest.
  const KIND = /^(change-order|estimate|work-order|price-list)-?/;
  const PAIR_KIND = { 'change-order': 'estimate', estimate: 'change-order', 'work-order': 'change-order', 'price-list': 'estimate' };
  const PAIR_LEAD = {
    'change-order': 'Pricing the job first?',
    estimate: 'Customer asking for extra work?',
    'work-order': 'Customer asking for extra work?',
    'price-list': 'Writing up one customer’s job?',
  };
  eleventyConfig.addFilter('relatedTemplates', (templates, slug) => {
    const kind = (s) => s.match(KIND)?.[1] ?? 'estimate';
    const trade = (s) => s.replace(KIND, '');
    const family = (k) => (k === 'change-order' ? 'change-order' : 'estimate');
    const mine = kind(slug);
    const pair = templates.find((t) => kind(t.slug) === PAIR_KIND[mine] && trade(t.slug) === trade(slug))
      || (mine === 'change-order' ? templates.find((t) => t.slug === 'estimate') : undefined);
    const others = templates.filter((t) => t.slug !== slug && family(kind(t.slug)) === family(mine));
    // Same-trade forms of the other kinds (work order, price list), so each links both ways.
    const sameTrade = trade(slug)
      ? templates.filter((t) => t.slug !== slug && t !== pair && trade(t.slug) === trade(slug))
      : [];
    return { pair, others, sameTrade, kind: mine, pairLead: PAIR_LEAD[mine] };
  });
  // The trade in a template slug (change-order-roofing -> roofing); empty for the general forms.
  eleventyConfig.addFilter('tradeOf', (slug) => slug.replace(KIND, ''));
  // FAQPage JSON-LD built from the same front matter as the visible FAQ, so the two always match.
  // Answers are HTML (they may hold links); the JSON-LD gets their plain text. `<` is escaped so the
  // JSON can't close its <script> tag.
  eleventyConfig.addFilter('faqJsonLd', (faq) => JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() },
    })),
  }).replace(/</g, '\\u003c'));
  // Puts html right after the first summary list of a state rules page, or before the article's end if it has none.
  eleventyConfig.addFilter('afterSummary', (content, html) => {
    const start = content.indexOf('<ul class="rule__summary">');
    const at = start >= 0 ? content.indexOf('</ul>', start) + '</ul>'.length : content.lastIndexOf('<p class="rule-footer">');
    return at > 0 ? content.slice(0, at) + '\n' + html + content.slice(at) : content + html;
  });
  eleventyConfig.addCollection('stateRules', (api) => api.getFilteredByGlob('src/state-rules/*.njk'));
}

export const config = {
  dir: { input: 'src', output: process.env.OUT_DIR || '_site' },
  pathPrefix: process.env.PATH_PREFIX || '/',
  htmlTemplateEngine: 'njk',
};
