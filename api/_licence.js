/* Unlock codes for My Play Star, checked without a database.
   STAR-XXXXXX-YYYYYY unlocks the game for a number of children; MORE-XXXXXX-YYYYYY adds children later.
   The first X says how many children (2 = 1 child, 3 = 2, … 9 = 8), the rest comes from the Stripe payment,
   and Y is a signature made with LICENCE_SECRET (set in Vercel). Never change the secret once codes are out. */
const crypto = require('crypto');

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I to mix up when typing on a TV
const PART = 6;
const KINDS = { STAR: 'main', MORE: 'addon' };

function base32(buf, len) {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5 && out.length < len) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
    if (out.length >= len) break;
  }
  return out;
}
const sign = (prefix, payload, secret) => base32(crypto.createHmac('sha256', secret).update(`${prefix.toLowerCase()}:${payload}`).digest(), PART);

/** The code for a paid Stripe Checkout session (always the same code for the same session).
 *  kind 'main' unlocks the game for `children`; kind 'addon' adds `children` more. */
function codeFor(sessionId, secret, kind = 'main', children = 1) {
  if (!secret) throw new Error('LICENCE_SECRET is not set');
  const n = Math.min(8, Math.max(1, Math.round(Number(children) || 1)));
  const prefix = kind === 'addon' ? 'MORE' : 'STAR';
  const payload = ALPHABET[n - 1] + base32(crypto.createHash('sha256').update(String(sessionId)).digest(), PART - 1);
  return `${prefix}-${payload}-${sign(prefix, payload, secret)}`;
}

/** Tidies what someone typed ("star abc def ghj klm") into { code, prefix, payload, sig }, or null if it can't be a code. */
function normalise(input) {
  let raw = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let prefix = 'STAR';
  const m = /^(STAR|MORE)/.exec(raw);
  if (m) { prefix = m[1]; raw = raw.slice(4); }
  raw = raw.replace(/O/g, '0').replace(/I/g, '1');
  if (raw.length !== PART * 2 || [...raw].some((c) => !ALPHABET.includes(c))) return null;
  const payload = raw.slice(0, PART), sig = raw.slice(PART);
  return { code: `${prefix}-${payload}-${sig}`, prefix, payload, sig };
}

/** { code, kind: 'main'|'addon', children } when the code is genuine, else null (constant-time compare). */
function check(input, secret) {
  const c = normalise(input);
  if (!c || !secret) return null;
  const want = Buffer.from(sign(c.prefix, c.payload, secret)), got = Buffer.from(c.sig);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  const children = ALPHABET.indexOf(c.payload[0]) + 1;
  if (children < 1 || children > 8) return null;
  return { code: c.code, kind: KINDS[c.prefix], children };
}
const isValid = (input, secret) => !!check(input, secret);

module.exports = { ALPHABET, codeFor, normalise, check, isValid };
