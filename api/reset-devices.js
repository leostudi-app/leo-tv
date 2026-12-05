/* GET /api/reset-devices?k=<code key>&t=<signature> → frees every device on a code. The link is only ever
   sent in the "I've lost my code" email, so only the person who paid can use it. Answers with a small page. */
const crypto = require('crypto');
const { resetToken, releaseDevices } = require('./_devices');

const page = (title, text) => `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} – My Play Star</title><link rel="stylesheet" href="/shop/site.css"></head><body><main class="page"><h1>${title}</h1><p>${text}</p><p><a class="btn" href="/play">Open My Play Star</a></p></main></body></html>`;

module.exports = async (req, res) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const k = String(q.get('k') || ''), t = String(q.get('t') || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.LICENCE_SECRET;
  const good = secret && /^[a-f0-9]{40}$/.test(k) && /^[a-f0-9]{24}$/.test(t)
    && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(resetToken(k, secret)));
  if (!good) { res.statusCode = 400; return res.end(page('That link didn\'t work', 'Please use the newest "I\'ve lost my code" email, or reply to it and we\'ll sort it out.')); }
  try {
    await releaseDevices(k, null);
    return res.end(page('Devices freed', 'Your code can now be used on up to 5 devices again. Devices that were already unlocked keep working; on a new device, just type the code in.'));
  } catch (e) {
    console.error('[reset-devices]', e.message);
    res.statusCode = 500; return res.end(page('Something went wrong', 'Please try the link again in a minute, or reply to the email and we\'ll sort it out.'));
  }
};
