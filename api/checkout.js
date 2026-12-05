/* Stripe Checkout for My Play Star.
   GET /api/checkout?children=2          → the full game for 2 children (first £19.99, each extra £4.99)
   GET /api/checkout?children=2&gift=1   → the same, bought as a gift (comes with a printable gift card)
   GET /api/checkout?addon=1             → one more child for a family that already has the game */
const { stripe, siteUrl, sendJson } = require('./_stripe');

const PRICE_PENCE = Number(process.env.PRICE_PENCE || 1999);
const EXTRA_PENCE = Number(process.env.EXTRA_CHILD_PENCE || 499);
const num = (url, key, lo, hi, dflt) => {
  const m = new RegExp(`[?&]${key}=(\\d+)`).exec(url || '');
  return m ? Math.min(hi, Math.max(lo, Number(m[1]))) : dflt;
};

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  const url = req.url || '', site = siteUrl(req);
  const gift = /[?&]gift=1\b/.test(url);
  const addon = num(url, 'addon', 0, 4, 0);
  const children = addon ? 0 : num(url, 'children', 1, 4, 1);
  const extraItem = (q) => ({ quantity: q, adjustable_quantity: { enabled: 'true', minimum: 1, maximum: addon ? 4 : 3 },
    price_data: { currency: 'gbp', unit_amount: EXTRA_PENCE, product_data: { name: 'My Play Star – extra child', description: 'Another child of the same family: their own name, host, level and progress.' } } });
  const items = {};
  if (addon) items[0] = extraItem(addon);
  else {
    items[0] = { quantity: 1, price_data: { currency: 'gbp', unit_amount: PRICE_PENCE,
      product_data: { name: gift ? 'My Play Star – gift (full game, 1 child)' : 'My Play Star – full game (1 child)',
        description: 'All the games, every level, the prize wheel and the child’s name spoken by their host. One-off payment, no subscription.' } } };
    if (children > 1) items[1] = extraItem(children - 1);
  }
  try {
    const session = await stripe('checkout/sessions', {
      method: 'POST',
      body: {
        mode: 'payment',
        line_items: items,
        allow_promotion_codes: 'true',
        billing_address_collection: 'auto',
        metadata: { gift: gift ? '1' : '0', kind: addon ? 'addon' : 'main' },
        payment_intent_data: { metadata: { gift: gift ? '1' : '0', kind: addon ? 'addon' : 'main' } },
        custom_text: { submit: { message: 'Your unlock code appears straight after payment and is emailed to you. Using it starts the download of digital content, after which the 14-day right to cancel no longer applies.' } },
        success_url: `${site}/thanks?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${site}/#price`
      }
    });
    res.statusCode = 303;
    res.setHeader('Location', session.url);
    res.setHeader('Cache-Control', 'no-store');
    return res.end();
  } catch (e) {
    console.error('[checkout]', e.message);
    res.statusCode = 303;
    res.setHeader('Location', `${site}/?checkout=unavailable#price`);
    return res.end();
  }
};
