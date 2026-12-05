/* Each child's own version of the app: name, host character, birthday and starting level.
   One app serves them all; which child is chosen by the web address it's opened from.
   To add a child: add an entry here (and a Vercel domain + TV app), then push — their voice lines are recorded automatically. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; // Node (tests, voice recording)
  else root.LeoKids = api; // Browser
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // host: one of HOSTS below (12 characters). level: 1 Little (3-5), 2 Middle (5-7), 3 Big (7-9).
  // born: 'YYYY-MM-DD' shows a birthday party on that day each year (null for none).
  // storageKey keeps each child's progress separate (and keeps progress saved before this change).
  const KIDS = {
    leo: { name: 'Leo', host: 'lion', born: '2022-11-25', level: 1, pronoun: 'he', storageKey: 'leo.v1', tvApk: 'latest/leo-tv.apk',
      domains: ['play.leostudi.app', 'leo-play-learn.vercel.app'] },
    arthur: { name: 'Arthur', host: 'dino', born: null, level: 1, pronoun: 'he', storageKey: 'arthur.v1', tvApk: 'arthur-latest/arthur-tv.apk',
      domains: ['arthur-play-learn.vercel.app'] },
    oliver: { name: 'Oliver', host: 'dino', born: null, level: 1, pronoun: 'he', storageKey: 'oliver.v1', tvApk: 'oliver-latest/oliver-tv.apk',
      domains: ['oliver-play-learn.vercel.app'] },
    seraphina: { name: 'Seraphina', host: 'princess', born: null, level: 1, pronoun: 'she', storageKey: 'seraphina.v1', tvApk: 'seraphina-latest/seraphina-tv.apk',
      domains: ['seraphina-play-learn.vercel.app'] },
    charlie: { name: 'Charlie', host: 'penguin', born: null, level: 3, pronoun: 'he', storageKey: 'charlie.v1', tvApk: 'charlie-latest/charlie-tv.apk',
      domains: ['charlie-play-learn.vercel.app'] },
    // My Play Star: the version sold on myplaystar.com: the grown-up sets the child up on the device, and it's a free trial until unlocked.
    shop: { name: 'Superstar', host: 'lion', born: null, level: 1, pronoun: 'they', storageKey: 'myplaystar.v1', tvApk: null, shop: true,
      domains: ['myplaystar.com', 'www.myplaystar.com', 'myplaystar.co.uk', 'myplaystar.vercel.app'] }
  };
  const HOSTS = ['lion', 'dino', 'princess', 'penguin', 'unicorn', 'robot', 'cat', 'puppy', 'bunny', 'panda', 'fox', 'monkey'];
  const PROFILE_KEY = 'myplaystar.profile';

  /** A shop child's details as typed by a grown-up, made safe: a first name (letters, spaces, - and ' only), a known host,
   *  a birthday as YYYY-MM-DD or null, and a level 1-3. Returns null when there's no usable name. */
  function cleanProfile(p) {
    if (!p || typeof p !== 'object') return null;
    const name = String(p.name || '').normalize('NFC').replace(/[^\p{L}\p{M}' -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!name) return null;
    const born = /^\d{4}-\d{2}-\d{2}$/.test(p.born || '') && !Number.isNaN(Date.parse(p.born)) ? p.born : null;
    const level = [1, 2, 3].includes(Number(p.level)) ? Number(p.level) : 1;
    const pronoun = ['he', 'she', 'they'].includes(p.pronoun) ? p.pronoun : 'they';
    const id = /^[a-z0-9]{1,8}$/.test(p.id || '') ? p.id : '';
    return { id, name: name[0].toUpperCase() + name.slice(1), host: HOSTS.includes(p.host) ? p.host : 'lion', born, level, pronoun };
  }

  /** The children set up on a device: { kids: [profile…], current: id }. Accepts the older single-child form. */
  function family(raw) {
    const list = raw && Array.isArray(raw.kids) ? raw.kids : raw && raw.name ? [raw] : [];
    const kids = [], seen = new Set();
    for (const k of list) {
      const p = cleanProfile(k);
      if (p && !seen.has(p.id) && kids.length < 8) { seen.add(p.id); kids.push(p); }
    }
    const current = kids.some((k) => k.id === (raw && raw.current)) ? raw.current : kids.length ? kids[0].id : '';
    return { kids, current };
  }
  /** A new id for another child on this device ('' is the first child, which keeps progress saved before profiles existed). */
  function newKidId(kids, rng = Math.random) {
    let id;
    do id = Math.floor(rng() * 36 ** 6).toString(36).padStart(6, '0'); while (kids.some((k) => k.id === id));
    return id;
  }
  const DEFAULT_KID = 'leo';
  const LEVELS = [
    { id: 1, name: 'Little', ages: '3–5' },
    { id: 2, name: 'Middle', ages: '5–7' },
    { id: 3, name: 'Big', ages: '7–9' }
  ];

  /** Which child this copy is for: ?kid=slug wins (for testing), then the web address, then Leo. */
  function pickKid(hostname = '', search = '') {
    const q = /[?&]kid=([a-z0-9-]+)/i.exec(search || '');
    if (q && KIDS[q[1].toLowerCase()]) return q[1].toLowerCase();
    const host = String(hostname || '').toLowerCase();
    for (const [slug, k] of Object.entries(KIDS)) if (k.domains.includes(host)) return slug;
    if (/^myplaystar[.-]/.test(host)) return 'shop'; // private preview links of the shop
    const prefix = host.split('.')[0].replace(/-play-learn$/, '').replace(/-.*$/, '');
    return KIDS[prefix] ? prefix : DEFAULT_KID;
  }

  /** The chosen child's settings. A shop copy takes its name, host, birthday and level from the saved profile. */
  function kid(slug, profile = null) {
    let k = KIDS[slug] || KIDS[DEFAULT_KID];
    const p = k.shop ? cleanProfile(profile) : null;
    if (k.shop) k = { ...k, ...(p || {}), needsSetup: !p, storageKey: k.storageKey + (p && p.id ? `.${p.id}` : '') };
    return { slug: KIDS[slug] ? slug : DEFAULT_KID, ...k, NAME: k.name.toUpperCase() };
  }

  /** Age they turn on this year's birthday, or null when today isn't their birthday. */
  function birthdayAge(k, d = new Date()) {
    if (!k.born) return null;
    const [y, m, day] = k.born.split('-').map(Number);
    if (d.getMonth() + 1 !== m || d.getDate() !== day) return null;
    const age = d.getFullYear() - y;
    return age > 0 ? age : null;
  }

  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  return { KIDS, DEFAULT_KID, LEVELS, HOSTS, PROFILE_KEY, cleanProfile, family, newKidId, pickKid, kid, birthdayAge, ordinal };
});
