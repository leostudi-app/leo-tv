/* Checks a first name before the voice recorder is asked to say it (also used by the recording workflow's list). */
const BLOCKED = require('../voice/blocked-words.json');
const ROOTS = ['fuck', 'cunt', 'shit', 'wank', 'twat', 'nigg', 'slut', 'whore', 'porn', 'bitch', 'pussy', 'penis', 'vagina', 'nazi', 'poop', 'willy']; // blocked even inside a longer word

/** A tidy first name if it's fine to record, or null (rude words, not name-like, too long). */
function recordableName(raw) {
  const name = String(raw || '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{M}' -]{2,20}$/u.test(name)) return null;
  if ((name.match(/\p{L}/gu) || []).length < 2 || /(.)\1\1/u.test(name.toLowerCase())) return null; // "aaa", "zz"
  const words = name.toLowerCase().split(/[\s'-]+/);
  const joined = name.toLowerCase().replace(/[^\p{L}]/gu, '');
  if (words.some((w) => BLOCKED.includes(w)) || ROOTS.some((b) => joined.includes(b))) return null;
  return name[0].toUpperCase() + name.slice(1);
}

module.exports = { recordableName };
