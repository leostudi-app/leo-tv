/* POST /api/redeem {code} → { ok, code, kind: 'main'|'addon', children } when the code is genuine. The app keeps it on the device. */
const { sendJson } = require('./_stripe');
const { check } = require('./_licence');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  if (!process.env.LICENCE_SECRET) return sendJson(res, 503, { ok: false, error: 'Unlocking is not set up yet' });
  const c = check(body && body.code, process.env.LICENCE_SECRET);
  if (!c) return sendJson(res, 200, { ok: false, error: "That code doesn't look right" });
  return sendJson(res, 200, { ok: true, ...c });
};
