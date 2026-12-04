/* GET /api/checkout            → Stripe Checkout for the full game (£19.99)
   GET /api/checkout?gift=1     → the same, bought as a gift (a printable gift card comes with the code) */
const { stripe, siteUrl, sendJson } = require('./_stripe');

const PRICE_PENCE = Number(process.env.PRICE_PENCE || 1999);

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  const gift = /[?&]gift=1\b/.test(req.url || '');
  const site = siteUrl(req);
  try {
    const session = await stripe('checkout/sessions', {
      method: 'POST',
      body: {
        mode: 'payment',
        line_items: { 0: { quantity: 1, price_data: { currency: 'gbp', unit_amount: PRICE_PENCE,
          product_data: { name: gift ? 'My Play Star – gift card (full game)' : 'My Play Star – full game',
            description: 'All 18 games, every level, the reward wheel and your child’s name spoken by their host. One-off payment, no subscription.' } } } },
        allow_promotion_codes: 'true',
        billing_address_collection: 'auto',
        metadata: { gift: gift ? '1' : '0' },
        payment_intent_data: { metadata: { gift: gift ? '1' : '0' } },
        custom_text: { submit: { message: 'Your unlock code appears straight after payment. Using it starts the download of digital content, after which the 14-day right to cancel no longer applies.' } },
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
