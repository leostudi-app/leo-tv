/* Phone → TV unlock hand-off.
   POST {id, code}  from the phone (after scanning the TV's QR code): checks the code, then parks it for that TV.
   GET  ?id=<id>    from the TV, every few seconds: returns {code} once (then it's gone), else {waiting:true}.
   Parked codes vanish after 15 minutes. The TV still redeems the code itself, so the 5-device limit applies. */
const { sendJson } = require('./_stripe');
const { check } = require('./_licence');
const { rpc } = require('./_devices');

const validId = (id) => typeof id === 'string' && /^[A-Z2-9]{12}$/.test(id);

module.exports = async (req, res) => {
  const secret = process.env.LICENCE_SECRET;
  if (!secret || !process.env.SUPABASE_SECRET_KEY) return sendJson(res, 503, { ok: false, error: 'Pairing is not set up yet' });
  try {
    if (req.method === 'GET') {
      const id = new URL(req.url, 'http://x').searchParams.get('id');
      if (!validId(id)) return sendJson(res, 400, { ok: false, error: 'Bad pairing id' });
      const code = await rpc('tv_pair_take', { p_id: id });
      return sendJson(res, 200, code ? { ok: true, code } : { ok: true, waiting: true });
    }
    if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    if (!body || !validId(body.id)) return sendJson(res, 400, { ok: false, error: 'That TV link has expired. Scan the code on the TV again.' });
    const c = check(body.code, secret);
    if (!c || c.kind !== 'main') return sendJson(res, 200, { ok: false, error: "That code doesn't look right. It should start with STAR-." });
    await rpc('tv_pair_put', { p_id: body.id, p_code: c.code });
    return sendJson(res, 200, { ok: true });
  } catch (e) {
    console.error('[pair]', e.message);
    return sendJson(res, 500, { ok: false, error: "Couldn't reach the TV just now. Try again, or type the code on the TV." });
  }
};
