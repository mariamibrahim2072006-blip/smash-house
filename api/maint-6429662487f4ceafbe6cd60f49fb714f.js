const { ready, getSql } = require('./_lib/db');
const { json, fail } = require('./_lib/http');

const ORDERS = ['SH-88UQBU1', 'SH-IPPX8CK'];
const BOOKINGS = ['BK-9BVTWV3'];

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
  await ready();
  const sql = getSql();
  let deletedOrders = 0, deletedBookings = 0;
  for (const ref of ORDERS) deletedOrders += (await sql`DELETE FROM smash.orders WHERE ref = ${ref} RETURNING id`).length;
  for (const ref of BOOKINGS) deletedBookings += (await sql`DELETE FROM smash.bookings WHERE ref = ${ref} RETURNING id`).length;
  const o = await sql`SELECT count(*)::int AS n FROM smash.orders`;
  const b = await sql`SELECT count(*)::int AS n FROM smash.bookings`;
  return json(res, 200, { deletedOrders, deletedBookings, remainingOrders: o[0].n, remainingBookings: b[0].n });
};
