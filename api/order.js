/* GET /api/order?session_id=cs_... → { code, kind, children, gift, emailed } once Stripe says the payment is complete. */
const { stripe, sendJson, siteUrl } = require('./_stripe');
const { orderFromSession } = require('./_order');
const { sendCodeEmail } = require('./_mail');

module.exports = async (req, res) => {
  const m = /[?&]session_id=(cs_[A-Za-z0-9_]+)/.exec(req.url || '');
  if (!m) return sendJson(res, 400, { error: 'Missing order reference' });
  try {
    const s = await stripe(`checkout/sessions/${m[1]}`);
    if (s.payment_status !== 'paid') return sendJson(res, 402, { error: 'Payment not complete yet' });
    const o = await orderFromSession(s);
    const email = s.customer_details && s.customer_details.email;
    const emailed = await sendCodeEmail({ to: email, ...o, site: siteUrl(req), orderId: s.id }); // sent once per order
    return sendJson(res, 200, { ...o, emailed });
  } catch (e) {
    console.error('[order]', e.message);
    return sendJson(res, e.status || 500, { error: 'Could not look up the order' });
  }
};
