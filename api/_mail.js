/* Order emails through Resend. Needs RESEND_API_KEY; sends from MAIL_FROM (default "My Play Star <hello@myplaystar.com>"). */
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FROM = () => process.env.MAIL_FROM || 'My Play Star <hello@myplaystar.com>';

/** The "here's your code" email. Same order = same idempotency key, so refreshing the thanks page never sends it twice. */
async function sendCodeEmail({ to, code, gift, kind = 'main', children = 1, site, orderId }) {
  if (!process.env.RESEND_API_KEY || !to) return false;
  const play = `${site}/play?code=${encodeURIComponent(code)}`;
  const giftUrl = `${site}/gift?code=${encodeURIComponent(code)}`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:auto;color:#2b2118">
  <h1 style="font-size:26px">Thank you! &#11088;</h1>
  <p>${kind === 'addon' ? `Here's your code to add <b>${children} more ${children === 1 ? 'child' : 'children'}</b> to My Play Star` : `Here's your unlock code for <b>My Play Star</b>, for ${children} ${children === 1 ? 'child' : 'children'}${gift ? ', ready to give as a present' : ''}`}:</p>
  <p style="font:bold 26px/1.2 ui-monospace,Menlo,monospace;letter-spacing:2px;background:#fff3c4;border:2px dashed #f28c28;border-radius:14px;padding:14px;text-align:center">${esc(code)}</p>
  ${gift ? `<p><a href="${esc(giftUrl)}" style="display:inline-block;background:#ffc93c;color:#2b2118;font-weight:bold;padding:12px 20px;border-radius:999px;text-decoration:none">Print the gift card</a></p>` : `<p><a href="${esc(play)}" style="display:inline-block;background:#e63946;color:#fff;font-weight:bold;padding:12px 20px;border-radius:999px;text-decoration:none">Play now</a></p>`}
  ${kind === 'addon' ? `<p><b>To use it:</b> open My Play Star, go to the grown-ups area (the gear), choose <b>Add a child</b>, then <b>I have a code</b>, and type the code.</p>` : `<p><b>On the TV, tablet or phone:</b> go to <b>${esc(site.replace(/^https?:\/\//, ''))}/play</b>, set up the child's name and host, then choose <b>&#11088; Unlock all games</b>, then <b>I have a code</b>, and type the code.</p>`}
  <p>The code works on up to 5 devices in your home: TV, tablets and phones. Keep this email safe.</p>
  <p style="color:#6b5f55;font-size:13px">Questions? Just reply to this email.</p>
</div>`;
  const text = `Thank you!\n\nYour My Play Star unlock code: ${code}\n\nGo to ${site}/play, set up the child, choose "Unlock all games", then "I have a code", and type the code.${gift ? `\n\nPrint the gift card: ${giftUrl}` : ''}\n`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `code-${orderId}` },
      body: JSON.stringify({ from: FROM(), to, reply_to: process.env.REPLY_TO || undefined, subject: kind === 'addon' ? 'Your My Play Star extra child code' : gift ? 'Your My Play Star gift code' : 'Your My Play Star unlock code', html, text })
    });
    if (!r.ok) console.error('[mail] send failed', r.status, await r.text().catch(() => ''));
    return r.ok;
  } catch (e) { console.error('[mail]', e.message); return false; }
}

module.exports = { sendCodeEmail, esc, FROM };
