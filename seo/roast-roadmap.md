# SEO Roast Roadmap: jobchit.com (2026-11-30)

Verdict: The plumbing is clean. The problem is that 26 free forms sit one click under a hub with nothing else linking to them.

Money pages: `/templates/` and every `/templates/<slug>/` page (search entry), and the waitlist at `/#waitlist` (conversion).

## What passed (checked 2026-11-30 against the live site)

- robots.txt is default-allow with a `Sitemap:` line; `/sitemap.xml` returns XML listing every public page.
- Unknown paths return a real 404 (`/no-such-page-xyz` → 404). `http://` and `www.` 301 to `https://jobchit.com/`.
- One locale (English), no hreflang needed. No UGC or borderline media.
- Bingbot, GPTBot, OAI-SearchBot, PerplexityBot and ClaudeBot all get 200 on `/pricing/`, with `$24` and `$240` in the server HTML.
- Templates open, print and download as PDF with no account or email (no demo wall). Home hero links to `/templates/` above the fold; Templates is in the main nav.
- Every public page has a self-referencing canonical; noindex pages stay out of the sitemap.

## Not measured

- Domain Rating, organic keywords, clean referring domains and competitor link gaps (no Ahrefs or DataForSEO access).
- Indexation and clicks per page (no Search Console access from this job).

| # | Tier | Issue | Revenue impact | Fix | Owner | Status |
|---|---|---|---|---|---|---|
| 1 | REVENUE | Each template page had 0 contextual links in from other pages; only the hub card list pointed at it | Google sees 26 equal leaf pages with no signal of which matter, so trade pages rank slower for "<trade> change order form" | "More free forms" block on every template page: the matching estimate or change order for the same trade, then every other form of the same kind, built from `src/_data/templates.js`; unit test enforces ≥ 3 contextual links in | agent | shipped in PR |
| 2 | REVENUE | No general "change order form" page; the head term is served only by the hub and the remodeler form | The highest-volume query in the niche has no page that exactly matches it | Add `/templates/change-order/` (a generic change-order form, like `/templates/estimate/`) through the daily template job | jobchit-step | next |
| 3 | REVENUE | State rules pages (California, Virginia) don't link to any change-order form | Visitors reading "changes must be in writing" have no one-click path to the free form or the waitlist | Add a link to the change-order templates under the quotes, once the founder approves the copy (state pages are founder-gated) | founder | next |
| 4 | COMPOUNDING | PDF footer says "Free template from jobchit.com" as plain text | Every printed or shared PDF is a missed brand link back to the site | Make `jobchit.com` in the sheet footer a link to `https://jobchit.com/` (brand anchor) and check the PDF stays one page | agent | next |
| 5 | COMPOUNDING | No `/llms.txt` and no JSON-LD (`Organization`, `WebSite`, template `DigitalDocument`) | AI answers have less structured data to cite Jobchit as the source of free contractor forms | Generate `llms.txt` from `templates.js` and the pricing constants at build time; add Organization/WebSite JSON-LD. Hold `Product`/`Offer` until the app is actually for sale | agent | next |
| 6 | COMPOUNDING | Links, rankings and indexation unknown | Can't size the link gap or see which templates earn clicks | Connect Search Console data to the weekly review; pull referring domains once a link tool is available | founder | next |
| 7 | COMPOUNDING | Template PDFs are indexable on their own and carry no call to action | A searcher landing on the bare PDF never sees the waitlist | Watch in Search Console; if PDFs outrank the HTML pages, add a short "jobchit.com/templates" line to the sheet footer (GitHub Pages can't send `X-Robots-Tag`) | founder | later |

## Fluff (ignore until rows above ship)

- `/templates/` meta description lists 7 trades; the page now has 14. No Open Graph or Twitter card tags. Hub cards aren't grouped by trade.
