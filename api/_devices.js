/* Up to 5 devices per unlock code, counted in the My Play Star Supabase project (table "activations").
   Codes are stored only as a keyed hash and devices as random ids made by the app; no names or emails.
   Needs SUPABASE_SECRET_KEY in Vercel (Supabase → Project Settings → API Keys → secret key).
   If the database isn't set up or can't be reached, unlocking still works: a paying family is never locked out by an outage. */
const crypto = require('crypto');

const DEVICE_LIMIT = Number(process.env.DEVICE_LIMIT || 5);
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://rxoeaqwjyoakmmihhdeb.supabase.co';
const validDevice = (d) => typeof d === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(d);

/** The stored form of a code: an HMAC, so the table alone never reveals a working code. */
function codeKey(code, secret) {
  return crypto.createHmac('sha256', secret).update(`devices:${code}`).digest('hex').slice(0, 40);
}
/** A signature for the "free up my devices" link in the lost-code email. */
function resetToken(key, secret) {
  return crypto.createHmac('sha256', secret).update(`reset:${key}`).digest('hex').slice(0, 24);
}

async function rpc(fn, args) {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return null;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(5000)
  });
  if (!r.ok) throw new Error(`supabase ${fn} ${r.status} ${(await r.text().catch(() => '')).slice(0, 200)}`);
  return r.json();
}

/** { ok, devices, limit } — ok:false only when the code is genuinely on DEVICE_LIMIT other devices already. */
async function registerDevice(code, device, secret) {
  if (!validDevice(device)) return { ok: false, missingDevice: true };
  try {
    const r = await rpc('register_device', { p_code: codeKey(code, secret), p_device: device, p_limit: DEVICE_LIMIT });
    return r || { ok: true, skipped: 'not-set-up' };
  } catch (e) {
    console.error('[devices] register failed, allowing', e.message);
    return { ok: true, skipped: 'error' };
  }
}
/** Frees one device, or every device for the code when device is null. */
async function releaseDevices(key, device) {
  return rpc('release_device', { p_code: key, p_device: device || null });
}

module.exports = { DEVICE_LIMIT, codeKey, resetToken, registerDevice, releaseDevices, validDevice, rpc };
