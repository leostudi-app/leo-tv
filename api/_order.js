/* What a paid Checkout session bought: the code, whether it's a gift, and for how many children. */
const { stripe } = require('./_stripe');
const { codeFor } = require('./_licence');

/** Counts children from what was actually paid for (the buyer can change quantities at checkout). */
async function orderFromSession(s) {
  const items = await stripe(`checkout/sessions/${s.id}/line_items`, { query: { limit: 10 } });
  let main = 0, extra = 0;
  for (const li of items.data || []) {
    if (/extra child/i.test(li.description || '')) extra += li.quantity || 0;
    else main += li.quantity || 0;
  }
  const kind = (s.metadata && s.metadata.kind) === 'addon' || !main ? 'addon' : 'main';
  const children = kind === 'addon' ? Math.max(1, extra) : 1 + extra;
  return { code: codeFor(s.id, process.env.LICENCE_SECRET, kind, children), kind, children, gift: !!(s.metadata && s.metadata.gift === '1') };
}

module.exports = { orderFromSession };
