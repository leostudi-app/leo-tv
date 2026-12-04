/* Unlock codes for My Play Star. A code is STAR-XXXXXX-YYYYYY: X comes from the Stripe payment, Y is a signature,
   so any device can check a code without a database. LICENCE_SECRET (set in Vercel) signs them; never change it
   once codes are out, or every code stops working. */
const crypto = require('crypto');

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I to mix up when typing on a TV
const PART = 6;

function base32(buf, len) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5 && out.length < len) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
    if (out.length >= len) break;
  }
  return out;
}
const sign = (payload, secret) => base32(crypto.createHmac('sha256', secret).update('star:' + payload).digest(), PART);

/** The code for a paid Stripe Checkout session (always the same code for the same session). */
function codeFor(sessionId, secret) {
  if (!secret) throw new Error('LICENCE_SECRET is not set');
  const payload = base32(crypto.createHash('sha256').update(String(sessionId)).digest(), PART);
  return `STAR-${payload}-${sign(payload, secret)}`;
}

/** Tidies what someone typed ("star abc def ghj klm") into STAR-ABCDEF-GHJKLM, or null if it can't be a code. */
function normalise(input) {
  const raw = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^STAR/, '').replace(/O/g, '0').replace(/I/g, '1');
  if (raw.length !== PART * 2 || [...raw].some((c) => !ALPHABET.includes(c))) return null;
  return `STAR-${raw.slice(0, PART)}-${raw.slice(PART)}`;
}

/** True when the code's signature matches (constant-time compare). */
function isValid(input, secret) {
  const code = normalise(input);
  if (!code || !secret) return false;
  const [, payload, sig] = code.split('-');
  const want = Buffer.from(sign(payload, secret)), got = Buffer.from(sig);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

module.exports = { ALPHABET, codeFor, normalise, isValid };
