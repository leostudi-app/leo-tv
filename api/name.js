/* POST /api/name {name} → asks the voice recorder (GitHub Actions) to record a first name it doesn't know yet.
   Only the first name is sent, nothing else. Needs GITHUB_DISPATCH_TOKEN (a GitHub token allowed to start the workflow). */
const { sendJson } = require('./_stripe');
const { recordableName } = require('./_names');
const { clipKey } = require('../core.js');
const manifest = new Set(require('../voice/manifest.json'));

const REPO = process.env.VOICE_REPO || 'leostudi-app/leo-tv';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const name = recordableName(body && body.name);
  if (!name) return sendJson(res, 200, { ok: false, reason: 'not-recordable' });
  const key = clipKey(name);
  if (manifest.has(key)) return sendJson(res, 200, { ok: true, key, ready: true });
  if (!process.env.GITHUB_DISPATCH_TOKEN) return sendJson(res, 200, { ok: false, reason: 'not-set-up', key });
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GITHUB_DISPATCH_TOKEN}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'myplaystar' },
      body: JSON.stringify({ event_type: 'record-name', client_payload: { name } })
    });
    if (!r.ok) { console.error('[name] dispatch failed', r.status); return sendJson(res, 200, { ok: false, reason: 'busy', key }); }
    return sendJson(res, 200, { ok: true, key, ready: false });
  } catch (e) {
    console.error('[name]', e.message);
    return sendJson(res, 200, { ok: false, reason: 'busy', key });
  }
};
