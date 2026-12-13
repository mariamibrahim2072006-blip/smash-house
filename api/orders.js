const { ready, getSql } = require('./_lib/db');
const { json, fail, body, normalizePhone, cleanText } = require('./_lib/http');
const { isAuthed } = require('./_lib/auth');
const { honeypotTripped, rateLimited } = require('./_lib/guard');

const DELIVERY_FEE = 25;
const STATUSES = ['new', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];

function makeRef(prefix) {
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  return prefix + '-' + stamp + rand;
}

function shape(r) {
  return {
    id: Number(r.id),
    ref: r.ref,
    name: r.customer_name,
    phone: r.phone,
    address: r.address,
    fulfilment: r.fulfilment,
    items: r.items,
    subtotal: r.subtotal,
    deliveryFee: r.delivery_fee,
    total: r.total,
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
      if (honeypotTripped(b)) return fail(res, 400, 'That order could not be sent. Please try again.');
      if (await rateLimited(sql, req, 'order', 20, 10)) {
        return fail(res, 429, 'Too many orders from this connection. Please try again in a few minutes.');
      }
      const name = cleanText(b.name, 80);
      const phone = normalizePhone(b.phone);
      const fulfilment = b.mode === 'pickup' ? 'pickup' : 'delivery';
      const address = cleanText(b.address, 200);
      const note = cleanText(b.note, 300);
      const lines = Array.isArray(b.items) ? b.items : [];

      if (name.length < 2) return fail(res, 400, 'Add your name');
      if (!phone) return fail(res, 400, 'Use a valid Egyptian mobile number');
      if (fulfilment === 'delivery' && address.length < 6) return fail(res, 400, 'Add a street and building');
      if (!lines.length) return fail(res, 400, 'The bag is empty');

      const wanted = new Map();
      for (const line of lines) {
        const id = cleanText(line && line.id, 60);
        const qty = Math.floor(Number(line && line.qty));
        if (!id || !Number.isFinite(qty) || qty < 1 || qty > 50) return fail(res, 400, 'That bag has an invalid line');
        wanted.set(id, (wanted.get(id) || 0) + qty);
      }

      const ids = Array.from(wanted.keys());
      const all = await sql`SELECT id, name, price, available FROM smash.menu_items`;
      const rows = all.filter(function (r) { return wanted.has(r.id); });
      if (rows.length !== ids.length) return fail(res, 409, 'One of those items is no longer on the menu');

      const priced = [];
      let subtotal = 0;
      for (const row of rows) {
        if (!row.available) return fail(res, 409, row.name + ' is off the menu today');
        const qty = wanted.get(row.id);
        subtotal += row.price * qty;
        priced.push({ id: row.id, name: row.name, price: row.price, qty: qty, lineTotal: row.price * qty });
      }
      priced.sort((a, b2) => a.name.localeCompare(b2.name));

      const fee = fulfilment === 'delivery' ? DELIVERY_FEE : 0;
      const total = subtotal + fee;

      let inserted = null;
      for (let attempt = 0; attempt < 4 && !inserted; attempt++) {
        const ref = makeRef('SH');
        try {
          const out = await sql`INSERT INTO smash.orders
            (ref, customer_name, phone, address, fulfilment, items, subtotal, delivery_fee, total, note)
            VALUES (${ref}, ${name}, ${phone}, ${fulfilment === 'delivery' ? address : null}, ${fulfilment},
                    ${JSON.stringify(priced)}::jsonb, ${subtotal}, ${fee}, ${total}, ${note || null})
            RETURNING *`;
          inserted = out[0];
        } catch (err) {
          if (!/duplicate key/i.test(String(err && err.message))) throw err;
        }
      }
      if (!inserted) return fail(res, 500, 'Could not save the order, please try again');

      return json(res, 201, { order: shape(inserted) });
    }

    if (req.method === 'GET') {
      if (!isAuthed(req)) return fail(res, 401, 'Sign in first');
      const status = String(req.query.status || 'all');
      const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
      const rows = STATUSES.includes(status)
        ? await sql`SELECT * FROM smash.orders WHERE status = ${status} ORDER BY created_at DESC LIMIT ${limit}`
        : await sql`SELECT * FROM smash.orders ORDER BY created_at DESC LIMIT ${limit}`;
      const counts = await sql`SELECT status, count(*)::int AS n FROM smash.orders GROUP BY status`;
      return json(res, 200, { orders: rows.map(shape), counts: counts, statuses: STATUSES });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('orders error', err);
    return fail(res, 500, 'Orders are unavailable right now');
  }
};
