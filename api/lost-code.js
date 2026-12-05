/* POST /api/lost-code {email} → emails the codes for every paid order made with that email.
   Always answers the same way, so it can't be used to find out who has bought. Needs RESEND_API_KEY and MAIL_FROM. */
const { stripe, sendJson, siteUrl } = require('./_stripe');
const { orderFromSession } = require('./_order');
const { FROM } = require('./_mail');
const { codeKey, resetToken } = require('./_devices');

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const email = String((body && body.email) || '').trim().toLowerCase();
  const reply = { ok: true, message: 'If we have an order for that email, the code is on its way.' };
  if (!/^[^@\s]{1,64}@[^@\s]{1,255}\.[a-z]{2,}$/i.test(email)) return sendJson(res, 400, { ok: false, error: 'Please enter a valid email' });
  if (!process.env.RESEND_API_KEY) return sendJson(res, 503, { ok: false, error: 'Email is not set up yet' });
  try {
    const list = await stripe('checkout/sessions', { query: { 'customer_details[email]': email, limit: 20 } });
    const paid = (list.data || []).filter((s) => s.payment_status === 'paid');
    const codes = [], resets = [];
    for (const s of paid) {
      const o = await orderFromSession(s);
      codes.push(`${o.code} (${o.kind === 'addon' ? `adds ${o.children} more ${o.children === 1 ? 'child' : 'children'}` : `${o.children} ${o.children === 1 ? 'child' : 'children'}`})`);
      const k = codeKey(o.code, process.env.LICENCE_SECRET); resets.push({ code: o.code, k, t: resetToken(k, process.env.LICENCE_SECRET) });
    }
    if (codes.length) {
      const site = siteUrl(req);
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: FROM(), to: email, subject: 'Your My Play Star unlock code',
          html: `<p>Here ${codes.length > 1 ? 'are your codes' : 'is your code'} for My Play Star:</p>${codes.map((c) => `<p style="font-size:22px;font-weight:bold;letter-spacing:2px">${esc(c)}</p>`).join('')}<p>Open <a href="${esc(site)}/play">${esc(site.replace('https://', ''))}/play</a>, then Grown-ups → Unlock, and type the code in.</p>`
            + `<p><b>Changed devices?</b> Each code works on up to 5 devices. If it says it's already in use on 5, free them all up here (devices already unlocked keep working):</p>`
            + resets.map((r) => `<p><a href="${esc(site)}/api/reset-devices?k=${r.k}&amp;t=${r.t}">Free up the devices for ${esc(r.code)}</a></p>`).join('')
        })
      });
      if (!r.ok) console.error('[lost-code] email failed', r.status);
    }
    return sendJson(res, 200, reply);
  } catch (e) {
    console.error('[lost-code]', e.message);
    return sendJson(res, 200, reply);
  }
};
