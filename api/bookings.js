const { ready, getSql } = require('./_lib/db');
const { json, fail, body, normalizePhone, cleanText, cairoToday } = require('./_lib/http');
const { isAuthed } = require('./_lib/auth');
const { honeypotTripped, rateLimited } = require('./_lib/guard');

const STATUSES = ['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show'];
const TIMES = [];
for (let h = 12; h <= 23; h++) {
  TIMES.push(String(h).padStart(2, '0') + ':00');
  TIMES.push(String(h).padStart(2, '0') + ':30');
}

function makeRef() {
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return 'BK-' + stamp + rand;
}

function shape(r) {
  return {
    id: Number(r.id),
    ref: r.ref,
    name: r.customer_name,
    phone: r.phone,
    party: r.party_size,
    date: r.booking_date instanceof Date ? r.booking_date.toISOString().slice(0, 10) : String(r.booking_date).slice(0, 10),
    time: r.booking_time,
    status: r.status,
    note: r.note,
    createdAt: r.created_at
  };
}

module.exports = async function handler(req, res) {
  try {
    await ready();
    const sql = getSql();

    if (req.method === 'POST') {
      const b = await body(req);
      if (honeypotTripped(b)) return fail(res, 400, 'That booking could not be sent. Please try again.');
      if (await rateLimited(sql, req, 'booking', 20, 10)) {
        return fail(res, 429, 'Too many booking requests from this connection. Please try again in a few minutes.');
      }
      const name = cleanText(b.name, 80);
      const phone = normalizePhone(b.phone);
      const party = Math.floor(Number(b.party));
      const date = cleanText(b.date, 10);
      let time = cleanText(b.time, 5);
      if (/^\d:\d\d$/.test(time)) time = '0' + time;

      if (name.length < 2) return fail(res, 400, 'Add your name');
      if (!phone) return fail(res, 400, 'Use a valid Egyptian mobile number');
      if (!Number.isFinite(party) || party < 1 || party > 40) return fail(res, 400, 'How many guests');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(res, 400, 'Pick a date');
      if (date < cairoToday()) return fail(res, 400, 'That date has passed');
      if (TIMES.indexOf(time) < 0) return fail(res, 400, 'Pick a time between 12:00 and 23:30');

      let inserted = null;
      for (let attempt = 0; attempt < 4 && !inserted; attempt++) {
        try {
          const out = await sql`INSERT INTO smash.bookings (ref, customer_name, phone, party_size, booking_date, booking_time, note)
            VALUES (${makeRef()}, ${name}, ${phone}, ${party}, ${date}, ${time}, ${cleanText(b.note, 300) || null})
            RETURNING *`;
          inserted = out[0];
        } catch (err) {
          if (!/duplicate key/i.test(String(err && err.message))) throw err;
        }
      }
      if (!inserted) return fail(res, 500, 'Could not save the booking, please try again');
      return json(res, 201, { booking: shape(inserted) });
    }

    if (req.method === 'GET') {
      if (!isAuthed(req)) return fail(res, 401, 'Sign in first');
      const status = String(req.query.status || 'all');
      const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
      const rows = STATUSES.includes(status)
        ? await sql`SELECT * FROM smash.bookings WHERE status = ${status} ORDER BY booking_date DESC, booking_time DESC LIMIT ${limit}`
        : await sql`SELECT * FROM smash.bookings ORDER BY booking_date DESC, booking_time DESC LIMIT ${limit}`;
      const counts = await sql`SELECT status, count(*)::int AS n FROM smash.bookings GROUP BY status`;
      return json(res, 200, { bookings: rows.map(shape), counts: counts, statuses: STATUSES });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('bookings error', err);
    return fail(res, 500, 'Bookings are unavailable right now');
  }
};
