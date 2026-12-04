/* POST /api/redeem {code} → { ok: true, code } when the code is genuine. The app then keeps it on the device. */
const { sendJson } = require('./_stripe');
const { normalise, isValid } = require('./_licence');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const code = normalise(body && body.code);
  if (!process.env.LICENCE_SECRET) return sendJson(res, 503, { ok: false, error: 'Unlocking is not set up yet' });
  if (!code || !isValid(code, process.env.LICENCE_SECRET)) return sendJson(res, 200, { ok: false, error: "That code doesn't look right" });
  return sendJson(res, 200, { ok: true, code });
};
