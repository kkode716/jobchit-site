// SITE_URL is the origin only (https://jobchit.com or https://<user>.github.io); PATH_PREFIX adds any subpath.
export default {
  name: 'Jobchit',
  url: (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, ''),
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
