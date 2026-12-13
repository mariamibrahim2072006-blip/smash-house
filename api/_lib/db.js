const { neon } = require('@neondatabase/serverless');

let client = null;
function getSql() {
  if (!client) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
    client = neon(process.env.DATABASE_URL);
  }
  return client;
}

const SEED = [
  { id: 'classic-smash', category: 'beef', name: 'The Classic Smash', price: 145, image: 'assets/beef-smash.jpg', sort: 1,
    description: 'Two 60g patties pressed thin, aged cheddar, house pickles, smash sauce, toasted brioche.' },
  { id: 'the-double', category: 'beef', name: 'The Double', price: 195, image: 'assets/beef-double.jpg', sort: 2,
    description: 'Four patties, double cheddar, caramelised onion, pickles, brioche. The one everyone orders.' },
  { id: 'triple-threat', category: 'beef', name: 'Triple Threat', price: 245, image: 'assets/beef-triple.jpg', sort: 3,
    description: 'Six patties stacked with cheddar and onion. Served with a side of fries to keep it civil.' },
  { id: 'black-label', category: 'beef', name: 'Black Label', price: 265, image: 'assets/beef-black.jpg', sort: 4,
    description: 'Dry-aged beef, smoked cheddar, truffle mayo, black pepper bun. Limited to twenty a night.' },
  { id: 'the-purist', category: 'beef', name: 'The Purist', price: 165, image: 'assets/beef-single.jpg', sort: 5,
    description: 'One thick patty, salt, pepper, butter-toasted bun. Nothing else unless you ask.' },
  { id: 'house-deluxe', category: 'beef', name: 'House Deluxe', price: 215, image: 'assets/beef-deluxe.jpg', sort: 6,
    description: 'Double beef, bacon jam, crisp lettuce, tomato, house sauce, served on a slate with fries.' },
  { id: 'crispy-classic', category: 'chicken', name: 'Crispy Classic', price: 155, image: 'assets/chick-crispy.jpg', sort: 7,
    description: 'Buttermilk-brined thigh, slaw, pickles, garlic mayo, brioche.' },
  { id: 'hot-honey', category: 'chicken', name: 'Hot Honey Chicken', price: 175, image: 'assets/chick-classic.jpg', sort: 8,
    description: 'Crispy chicken, hot honey glaze, pickled chilli, slaw, garlic mayo.' },
  { id: 'grilled-chicken', category: 'chicken', name: 'Char-Grilled Chicken', price: 165, image: 'assets/chick-grill.jpg', sort: 9,
    description: 'Grilled breast, lemon herb yoghurt, tomato, rocket, toasted bun.' },
  { id: 'chicken-smash', category: 'chicken', name: 'Chicken Smash', price: 185, image: 'assets/chick-tray.jpg', sort: 10,
    description: 'Smashed chicken patty, cheddar, jalapeno mayo, lettuce, pickles.' },
  { id: 'classic-fries', category: 'fries', name: 'Classic Fries', price: 65, image: 'assets/fries-classic.jpg', sort: 11,
    description: 'Twice-fried, sea salt, served in a basket. Ask for the house sauce.' },
  { id: 'truffle-fries', category: 'fries', name: 'Parmesan & Truffle Fries', price: 95, image: 'assets/fries-truffle.jpg', sort: 12,
    description: 'Parmesan, truffle oil, flat-leaf parsley, cracked pepper.' },
  { id: 'cheese-fries', category: 'fries', name: 'Cheese Overload Fries', price: 110, image: 'assets/fries-cheese.jpg', sort: 13,
    description: 'Cheddar sauce, crispy onions, chives. Built to be shared, rarely is.' },
  { id: 'house-cola', category: 'drinks', name: 'House Cola', price: 45, image: 'assets/drink-cola.jpg', sort: 14,
    description: 'Ice cold, in a heavy glass, with a wedge of lemon.' },
  { id: 'lemonade', category: 'drinks', name: 'Fresh Lemonade', price: 55, image: 'assets/drink-lemon.jpg', sort: 15,
    description: 'Squeezed to order, mint, crushed ice.' },
  { id: 'choc-shake', category: 'drinks', name: 'Chocolate Shake', price: 85, image: 'assets/drink-choc.jpg', sort: 16,
    description: 'Real chocolate, thick pour, whipped cream on top.' },
  { id: 'vanilla-shake', category: 'drinks', name: 'Vanilla Shake', price: 80, image: 'assets/drink-vanilla.jpg', sort: 17,
    description: 'Madagascar vanilla, thick pour, no syrup.' }
];

let readyPromise = null;
function ready() {
  if (!readyPromise) {
    readyPromise = init().catch((err) => { readyPromise = null; throw err; });
  }
  return readyPromise;
}

async function init() {
  const sql = getSql();
  await sql`CREATE SCHEMA IF NOT EXISTS smash`;
  await sql`CREATE TABLE IF NOT EXISTS smash.menu_items (
    id text PRIMARY KEY,
    category text NOT NULL,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    price integer NOT NULL CHECK (price >= 0),
    image text NOT NULL DEFAULT '',
    available boolean NOT NULL DEFAULT true,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS smash.orders (
    id bigserial PRIMARY KEY,
    ref text UNIQUE NOT NULL,
    customer_name text NOT NULL,
    phone text NOT NULL,
    address text,
    fulfilment text NOT NULL CHECK (fulfilment IN ('delivery','pickup')),
    items jsonb NOT NULL,
    subtotal integer NOT NULL,
    delivery_fee integer NOT NULL DEFAULT 0,
    total integer NOT NULL,
    status text NOT NULL DEFAULT 'new',
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS smash.bookings (
    id bigserial PRIMARY KEY,
    ref text UNIQUE NOT NULL,
    customer_name text NOT NULL,
    phone text NOT NULL,
    party_size integer NOT NULL CHECK (party_size BETWEEN 1 AND 40),
    booking_date date NOT NULL,
    booking_time text NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    note text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS smash.request_log (
    id bigserial PRIMARY KEY,
    ip_hash text NOT NULL,
    scope text NOT NULL,
    at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS request_log_idx ON smash.request_log (ip_hash, scope, at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS orders_created_idx ON smash.orders (created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS bookings_date_idx ON smash.bookings (booking_date, booking_time)`;

  const rows = await sql`SELECT count(*)::int AS n FROM smash.menu_items`;
  if (rows[0].n === 0) {
    for (const it of SEED) {
      await sql`INSERT INTO smash.menu_items (id, category, name, description, price, image, available, sort_order)
        VALUES (${it.id}, ${it.category}, ${it.name}, ${it.description}, ${it.price}, ${it.image}, true, ${it.sort})
        ON CONFLICT (id) DO NOTHING`;
    }
  }
}

module.exports = { getSql, ready, SEED };
