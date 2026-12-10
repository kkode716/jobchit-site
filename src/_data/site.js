// SITE_URL is the origin only (https://jobchit.com or https://<user>.github.io); PATH_PREFIX adds any subpath.
const url = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, '');

export default {
  name: 'Jobchit',
  url,
  // Link previews (og:url, og:image) need an https origin a crawler can reach, so a local http build points them at
  // the live site; any https SITE_URL (github.io or jobchit.com) is used as is, the same origin as the canonical link.
  publicUrl: url.startsWith('https://') ? url : 'https://jobchit.com',
  // The link preview image (1200x630), rendered by scripts/og-image.mjs.
  ogImage: '/assets/og/jobchit-og.png',
  ogImageAlt: 'Jobchit logo with the line: Free change order and estimate forms for contractors.',
  // The business Gmail from TODO.md H5. Empty until it exists; the Pages workflow refuses to publish without it.
  contactEmail: process.env.CONTACT_EMAIL || '',
  // GoatCounter site code (the part before .goatcounter.com). Empty = no analytics script is emitted.
  goatcounterCode: process.env.GOATCOUNTER_CODE || '',
  // Every template as PDF and Word in one ZIP, built by scripts/pack.mjs into /downloads/.
  packFile: 'jobchit-contractor-form-pack.zip',
  // Founding Member offer (board decision Dec 8, JOB-59). Exact wording from launch/founding-member-offer.md: no counters,
  // no launch date, no "lifetime". Shown next to every waitlist form.
  founding: 'First 50 on the waitlist get a Founding Member rate: $12/mo locked for as long as you stay subscribed (normal price $24/mo when the app launches).',
};
