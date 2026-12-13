const { ready, getSql } = require('../_lib/db');
const { json, fail, body, cleanText } = require('../_lib/http');
const { isAuthed } = require('../_lib/auth');

const CATS = ['beef', 'chicken', 'fries', 'drinks'];

module.exports = async function handler(req, res) {
  if (!isAuthed(req)) return fail(res, 401, 'Sign in first');
  const id = String(req.query.id || '');
  if (!id) return fail(res, 400, 'Missing item id');

  try {
    await ready();
    const sql = getSql();
    const found = await sql`SELECT * FROM smash.menu_items WHERE id = ${id}`;
    if (!found.length) return fail(res, 404, 'No such menu item');

    if (req.method === 'PATCH') {
      const b = await body(req);
      const cur = found[0];
      const name = b.name === undefined ? cur.name : cleanText(b.name, 80);
      const category = b.category === undefined ? cur.category : (CATS.includes(b.category) ? b.category : null);
      const description = b.description === undefined ? cur.description : cleanText(b.description, 240);
      const image = b.image === undefined ? cur.image : cleanText(b.image, 200);
      const available = b.available === undefined ? cur.available : Boolean(b.available);
      let price = cur.price;
      if (b.price !== undefined) {
        price = Math.round(Number(b.price));
        if (!Number.isFinite(price) || price < 0 || price > 100000) return fail(res, 400, 'Price must be a number in EGP');
      }
      if (!name) return fail(res, 400, 'Name is required');
      if (!category) return fail(res, 400, 'Category must be beef, chicken, fries or drinks');

      const rows = await sql`UPDATE smash.menu_items
        SET name = ${name}, category = ${category}, description = ${description}, price = ${price},
            image = ${image}, available = ${available}, updated_at = now()
        WHERE id = ${id} RETURNING *`;
      return json(res, 200, { item: rows[0] });
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM smash.menu_items WHERE id = ${id}`;
      return json(res, 200, { deleted: id });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('menu item error', err);
    return fail(res, 500, 'Could not update the menu item');
  }
};
