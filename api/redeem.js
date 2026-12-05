/* POST /api/redeem {code, device} → { ok, code, kind: 'main'|'addon', children } when the code is genuine
   and is on no more than 5 devices. The app keeps it on the device. */
const { sendJson } = require('./_stripe');
const { check } = require('./_licence');
const { registerDevice, DEVICE_LIMIT } = require('./_devices');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  if (!process.env.LICENCE_SECRET) return sendJson(res, 503, { ok: false, error: 'Unlocking is not set up yet' });
  const c = check(body && body.code, process.env.LICENCE_SECRET);
  if (!c) return sendJson(res, 200, { ok: false, error: "That code doesn't look right" });
  const d = await registerDevice(c.code, body && body.device, process.env.LICENCE_SECRET);
  if (d.missingDevice) return sendJson(res, 200, { ok: false, error: 'Please refresh the page and try the code again.' });
  if (!d.ok) {
    return sendJson(res, 200, { ok: false, full: true,
      error: `This code is already in use on ${DEVICE_LIMIT} devices. To use it here, free up a device: on one you no longer use, open Grown-ups and choose "Remove this device", or use "I've lost my code" on myplaystar.com and follow the link in the email.` });
  }
  return sendJson(res, 200, { ok: true, ...c, devices: d.devices, limit: d.limit });
};
