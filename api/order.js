/* GET /api/order?session_id=cs_... → { code, gift } once Stripe says the payment is complete. */
const { stripe, sendJson } = require('./_stripe');
const { codeFor } = require('./_licence');

module.exports = async (req, res) => {
  const m = /[?&]session_id=(cs_[A-Za-z0-9_]+)/.exec(req.url || '');
  if (!m) return sendJson(res, 400, { error: 'Missing order reference' });
  try {
    const s = await stripe(`checkout/sessions/${m[1]}`);
    if (s.payment_status !== 'paid') return sendJson(res, 402, { error: 'Payment not complete yet' });
    return sendJson(res, 200, { code: codeFor(s.id, process.env.LICENCE_SECRET), gift: s.metadata && s.metadata.gift === '1' });
  } catch (e) {
    console.error('[order]', e.message);
    return sendJson(res, e.status || 500, { error: 'Could not look up the order' });
  }
};
