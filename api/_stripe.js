/* Tiny Stripe REST client (no packages needed). STRIPE_SECRET_KEY is set in Vercel by the owner. */
function form(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(v)}`);
  }
  return out.join('&');
}

async function stripe(path, { method = 'GET', body = null, query = null } = {}) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { const e = new Error('Payments are not set up yet'); e.status = 503; throw e; }
  const url = `https://api.stripe.com/v1/${path}${query ? `?${form(query)}` : ''}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body ? form(body) : undefined
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error('[stripe]', path, r.status, data.error && data.error.message);
    const e = new Error('Payment service error'); e.status = 502; throw e;
  }
  return data;
}

/** The site's own address, from the request (so previews and the live domain both work). */
function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'myplaystar.com').replace(/[^a-z0-9.:-]/gi, '');
  return `https://${host}`;
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

module.exports = { stripe, form, siteUrl, sendJson };
