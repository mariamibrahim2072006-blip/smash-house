const { json, fail } = require('../_lib/http');
const { clearCookie } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
  res.setHeader('Set-Cookie', clearCookie());
  return json(res, 200, { ok: true });
};
