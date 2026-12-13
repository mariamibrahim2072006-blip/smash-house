const { ready, getSql } = require('./_lib/db');
const { json, fail, body, cleanText } = require('./_lib/http');
const { isAuthed } = require('./_lib/auth');

const CATS = ['beef', 'chicken', 'fries', 'drinks'];

function mapRow(r) {
  return {
    id: r.id,
    category: r.category,
    name: r.name,
    description: r.description,
    price: r.price,
    image: r.image,
    available: r.available
  };
}

module.exports = async function handler(req, res) {
  try {
    await ready();
    const sql = getSql();

    if (req.method === 'GET') {
      const includeHidden = String(req.query.all || '') === '1' && isAuthed(req);
      const rows = includeHidden
        ? await sql`SELECT * FROM smash.menu_items ORDER BY sort_order, name`
        : await sql`SELECT * FROM smash.menu_items WHERE available = true ORDER BY sort_order, name`;
      return json(res, 200, { items: rows.map(mapRow) });
    }

    if (req.method === 'POST') {
      if (!isAuthed(req)) return fail(res, 401, 'Sign in first');
      const b = await body(req);
      const name = cleanText(b.name, 80);
      const category = CATS.includes(b.category) ? b.category : null;
      const price = Math.round(Number(b.price));
      const description = cleanText(b.description, 240);
      const image = cleanText(b.image, 200);
      const id = cleanText(b.id, 60).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
      if (!name) return fail(res, 400, 'Name is required');
      if (!category) return fail(res, 400, 'Category must be beef, chicken, fries or drinks');
      if (!Number.isFinite(price) || price < 0 || price > 100000) return fail(res, 400, 'Price must be a number in EGP');
      if (!id) return fail(res, 400, 'Give the item a short id, letters and dashes only');

      const exists = await sql`SELECT 1 FROM smash.menu_items WHERE id = ${id}`;
      if (exists.length) return fail(res, 409, 'An item with that id already exists');

      const max = await sql`SELECT COALESCE(max(sort_order), 0)::int AS m FROM smash.menu_items`;
      const rows = await sql`INSERT INTO smash.menu_items (id, category, name, description, price, image, available, sort_order)
        VALUES (${id}, ${category}, ${name}, ${description}, ${price}, ${image}, ${b.available !== false}, ${max[0].m + 1})
        RETURNING *`;
      return json(res, 201, { item: mapRow(rows[0]) });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('menu error', err);
    return fail(res, 500, 'Menu is unavailable right now');
  }
};
