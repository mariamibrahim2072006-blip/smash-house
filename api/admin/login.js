const { json, fail, body } = require('../_lib/http');
const { checkPassword, createToken, sessionCookie } = require('../_lib/auth');

const attempts = new Map();

function tooMany(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  attempts.set(ip, list);
  return list.length >= 8;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return fail(res, 429, 'Too many tries, wait a few minutes');

  const b = await body(req);
  if (!checkPassword(b.password)) {
    const list = attempts.get(ip) || [];
    list.push(Date.now());
    attempts.set(ip, list);
    return fail(res, 401, 'Wrong password');
  }
  attempts.delete(ip);
  res.setHeader('Set-Cookie', sessionCookie(createToken()));
  return json(res, 200, { ok: true });
};
