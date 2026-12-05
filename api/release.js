/* POST /api/release {code, device} → frees this device's place on the code (Grown-ups → Remove this device). */
const { sendJson } = require('./_stripe');
const { check } = require('./_licence');
const { codeKey, releaseDevices, validDevice } = require('./_devices');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  if (!process.env.LICENCE_SECRET) return sendJson(res, 503, { ok: false, error: 'Not set up yet' });
  const c = check(body && body.code, process.env.LICENCE_SECRET);
  if (!c || !validDevice(body && body.device)) return sendJson(res, 400, { ok: false, error: 'Not a code on this device' });
  try {
    await releaseDevices(codeKey(c.code, process.env.LICENCE_SECRET), body.device);
    return sendJson(res, 200, { ok: true });
  } catch (e) {
    console.error('[release]', e.message);
    return sendJson(res, 200, { ok: false, error: 'Could not free the device just now. Please try again.' });
  }
};
