// Markup and change-order price calculator. Runs in the browser only; nothing is sent anywhere.
const $ = (id) => document.getElementById(id);
const num = (id) => { const v = parseFloat($(id).value); return Number.isFinite(v) && v >= 0 ? v : 0; };
const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const pct = (n) => (Math.round(n * 100) / 100).toString() + '%';

export function priceFromMarkup(cost, markupPct) { return cost * (1 + markupPct / 100); }
export function priceFromMargin(cost, marginPct) { return marginPct >= 100 ? NaN : cost / (1 - marginPct / 100); }

function basic() {
  const cost = num('b-cost');
  const by = document.querySelector('input[name="b-mode"]:checked').value;
  const input = num('b-pct');
  const price = by === 'markup' ? priceFromMarkup(cost, input) : priceFromMargin(cost, input);
  const out = $('b-out');
  if (!Number.isFinite(price)) { out.textContent = 'A margin of 100% or more is not possible. Pick a lower number.'; return; }
  const profit = price - cost;
  const markup = cost ? (profit / cost) * 100 : by === 'markup' ? input : 0;
  const margin = price ? (profit / price) * 100 : 0;
  out.innerHTML = `<dl class="calc__res"><div><dt>Price to charge</dt><dd>${usd(price)}</dd></div><div><dt>Profit</dt><dd>${usd(profit)}</dd></div><div><dt>Markup</dt><dd>${pct(markup)}</dd></div><div><dt>Margin</dt><dd>${pct(margin)}</dd></div></dl>`;
}

function change() {
  const labor = num('c-labor'), mats = num('c-mats'), oh = num('c-oh'), mk = num('c-mk'), orig = num('c-orig');
  const direct = labor + mats;
  const overhead = direct * oh / 100;
  const subtotal = direct + overhead;
  const markup = subtotal * mk / 100;
  const price = subtotal + markup;
  $('c-out').innerHTML = `<dl class="calc__res"><div><dt>Labor and materials</dt><dd>${usd(direct)}</dd></div><div><dt>Overhead</dt><dd>${usd(overhead)}</dd></div><div><dt>Markup</dt><dd>${usd(markup)}</dd></div><div><dt>Change-order price</dt><dd>${usd(price)}</dd></div><div><dt>New contract total</dt><dd>${usd(orig + price)}</dd></div></dl>`;
}

for (const f of document.querySelectorAll('[data-calc] input')) f.addEventListener('input', () => (f.closest('[data-calc]').dataset.calc === 'basic' ? basic() : change()));
basic(); change();
