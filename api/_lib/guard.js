const crypto = require('crypto');

function clientIp(req) {
  const raw = (req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return raw || 'unknown';
}

function hashIp(req) {
  const salt = process.env.ADMIN_SESSION_SECRET || 'smash-house';
  return crypto.createHash('sha256').update(salt + '|' + clientIp(req)).digest('hex').slice(0, 40);
}

function honeypotTripped(payload) {
  const value = payload && payload.hp;
  return typeof value === 'string' && value.trim().length > 0;
}

async function rateLimited(sql, req, scope, limit, minutes) {
  const ipHash = hashIp(req);
  await sql`INSERT INTO smash.request_log (ip_hash, scope) VALUES (${ipHash}, ${scope})`;
  const rows = await sql`SELECT count(*)::int AS n FROM smash.request_log
    WHERE ip_hash = ${ipHash} AND scope = ${scope}
      AND at > now() - make_interval(mins => ${minutes})`;
  if (Math.random() < 0.05) {
    await sql`DELETE FROM smash.request_log WHERE at < now() - interval '1 day'`;
  }
  return rows[0].n > limit;
}

module.exports = { honeypotTripped, rateLimited };
