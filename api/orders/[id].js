const { ready, getSql } = require('../_lib/db');
const { json, fail, body } = require('../_lib/http');
const { isAuthed } = require('../_lib/auth');

const STATUSES = ['new', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];

module.exports = async function handler(req, res) {
  if (!isAuthed(req)) return fail(res, 401, 'Sign in first');
  if (req.method !== 'PATCH') return fail(res, 405, 'Method not allowed');
  const id = Number(req.query.id);
  if (!Number.isFinite(id)) return fail(res, 400, 'Bad order id');

  try {
    await ready();
    const sql = getSql();
    const b = await body(req);
    if (!STATUSES.includes(b.status)) return fail(res, 400, 'Unknown status');
    const rows = await sql`UPDATE smash.orders SET status = ${b.status}, updated_at = now() WHERE id = ${id} RETURNING *`;
    if (!rows.length) return fail(res, 404, 'No such order');
    return json(res, 200, { order: rows[0] });
  } catch (err) {
    console.error('order patch error', err);
    return fail(res, 500, 'Could not update the order');
  }
};
