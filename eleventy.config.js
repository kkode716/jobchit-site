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
  eleventyConfig.addFilter('relatedTemplates', (templates, slug) => {
    const kind = (s) => (s.startsWith('change-order') ? 'change-order' : 'estimate');
    const trade = (s) => s.replace(/^(change-order|estimate)-?/, '');
    const mine = kind(slug);
    const other = mine === 'change-order' ? 'estimate' : 'change-order';
    const pair = templates.find((t) => kind(t.slug) === other && trade(t.slug) === trade(slug))
      || (mine === 'change-order' ? templates.find((t) => t.slug === 'estimate') : undefined);
    const others = templates.filter((t) => t.slug !== slug && kind(t.slug) === mine);
    return { pair, others, kind: mine };
  });
  // The trade in a template slug (change-order-roofing -> roofing); empty for the general forms.
  eleventyConfig.addFilter('tradeOf', (slug) => slug.replace(/^(change-order|estimate)-?/, ''));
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
  eleventyConfig.addCollection('stateRules', (api) => api.getFilteredByGlob('src/state-rules/*.njk'));
}

export const config = {
  dir: { input: 'src', output: process.env.OUT_DIR || '_site' },
  pathPrefix: process.env.PATH_PREFIX || '/',
  htmlTemplateEngine: 'njk',
};
