/* Owner-only code maker: GET shows a small form, POST makes fresh unlock codes (for giveaways, reviewers,
   Etsy orders or replacements). Protected by ADMIN_KEY, which the owner sets in Vercel (16+ characters).
   Codes come from random ids, so each one is unique and checks out exactly like a paid code. */
const crypto = require('crypto');
const { codeFor } = require('./_licence');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const page = (body) => `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Make codes – My Play Star</title><link rel="stylesheet" href="/shop/site.css"><style>label{display:block;margin:12px 0 4px;font-weight:700}input,select{font:inherit;padding:10px;border-radius:12px;border:2px solid #ddd;width:100%;max-width:340px}li{margin:10px 0}code{font-size:18px;font-weight:800}</style></head><body><main class="page"><h1>Make unlock codes</h1>${body}</main></body></html>`;

const form = (msg = '') => `${msg ? `<p><b>${esc(msg)}</b></p>` : ''}
<form method="post" action="/api/make-codes">
  <label for="key">Admin key</label><input id="key" name="key" type="password" autocomplete="current-password" required>
  <label for="n">How many codes</label><input id="n" name="n" type="number" min="1" max="20" value="3">
  <label for="children">Children per code</label><select id="children" name="children">${[1, 2, 3, 4].map((c) => `<option>${c}</option>`).join('')}</select>
  <label for="kind">Type</label><select id="kind" name="kind"><option value="main">Full game (STAR-)</option><option value="addon">Extra child add-on (MORE-)</option></select>
  <p><button class="btn" type="submit">Make codes</button></p>
</form>`;

function keyOk(given) {
  const want = process.env.ADMIN_KEY || '';
  if (want.length < 16) return false; // not set up (or too weak): refuse rather than guessable
  const a = crypto.createHash('sha256').update(String(given || '')).digest();
  const b = crypto.createHash('sha256').update(want).digest();
  return crypto.timingSafeEqual(a, b);
}

async function readForm(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 4000) break; }
  return new URLSearchParams(raw);
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'POST') return res.end(page(form()));

  try {
    const f = await readForm(req);
    if (!process.env.ADMIN_KEY || process.env.ADMIN_KEY.length < 16) { res.statusCode = 503; return res.end(page(form('ADMIN_KEY is not set in Vercel yet (it needs 16+ characters).'))); }
    if (!keyOk(f.get('key'))) {
      console.warn('[make-codes] wrong admin key');
      await new Promise((r) => setTimeout(r, 1500)); // slow down guessing
      res.statusCode = 403; return res.end(page(form('That admin key is wrong.')));
    }
    const n = Math.min(20, Math.max(1, parseInt(f.get('n'), 10) || 1));
    const children = Math.min(4, Math.max(1, parseInt(f.get('children'), 10) || 1));
    const kind = f.get('kind') === 'addon' ? 'addon' : 'main';
    const secret = process.env.LICENCE_SECRET;
    const codes = Array.from({ length: n }, () => codeFor(`manual:${crypto.randomUUID()}`, secret, kind, children));
    console.log('[make-codes] made', n, kind, 'codes for', children, 'child(ren)'); // never log the codes themselves
    const list = codes.map((c) => `<li><code>${esc(c)}</code>${kind === 'main' ? ` · <a href="/gift?code=${encodeURIComponent(c)}" target="_blank" rel="noopener">gift card</a>` : ''}</li>`).join('');
    return res.end(page(`<p>${n} new ${kind === 'main' ? 'full-game' : 'add-on'} code${n === 1 ? '' : 's'} for ${children} ${children === 1 ? 'child' : 'children'}. Each works on up to 5 devices. Copy them somewhere safe: this page won't show them again.</p><ol>${list}</ol><p><a href="/api/make-codes">Make more</a></p>`));
  } catch (e) {
    console.error('[make-codes]', e.message);
    res.statusCode = 500; return res.end(page(form('Something went wrong making the codes. Try again.')));
  }
};
