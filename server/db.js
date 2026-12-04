const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const defaultDbPath = path.join(__dirname, 'data', 'sparaya.sqlite');
const legacyDbPath = path.join(__dirname, 'data', '2hands.sqlite');
const configuredPath = process.env.DB_PATH || defaultDbPath;
const dbPath = path.isAbsolute(configuredPath)
  ? configuredPath
  : path.resolve(__dirname, '..', configuredPath);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
// Preserve existing local data when transitioning from legacy 2hands.sqlite to sparaya.sqlite
if (!fs.existsSync(dbPath) && fs.existsSync(legacyDbPath)) {
  fs.copyFileSync(legacyDbPath, dbPath);
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

db.exec(`
CREATE TABLE IF NOT EXISTS therapists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('owner','admin','receptionist','therapist')),
  therapist_id INTEGER REFERENCES therapists(id) ON DELETE SET NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  price REAL NOT NULL DEFAULT 0 CHECK(price >= 0),
  duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK(duration_minutes > 0),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  service_id INTEGER NOT NULL REFERENCES services(id),
  therapist_id INTEGER REFERENCES therapists(id) ON DELETE SET NULL,
  appointment_date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','completed','cancelled')),
  source TEXT NOT NULL DEFAULT 'online' CHECK(source IN ('online','walk-in','staff')),
  notes TEXT DEFAULT '',
  reminded_at TEXT DEFAULT NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL UNIQUE REFERENCES appointments(id),
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  amount REAL NOT NULL CHECK(amount >= 0),
  method TEXT NOT NULL CHECK(method IN ('Cash','GCash','Maya','Card','Other')),
  reference TEXT DEFAULT '',
  paid_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  received_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'General',
  sku TEXT DEFAULT '',
  unit TEXT NOT NULL DEFAULT 'pcs',
  quantity REAL NOT NULL DEFAULT 0 CHECK(quantity >= 0),
  minimum_quantity REAL NOT NULL DEFAULT 5 CHECK(minimum_quantity >= 0),
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL REFERENCES inventory_items(id),
  movement_type TEXT NOT NULL CHECK(movement_type IN ('stock-in','stock-out')),
  quantity REAL NOT NULL CHECK(quantity > 0),
  note TEXT DEFAULT '',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  details TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_therapist ON appointments(therapist_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
`);

// Migrations for discounts, reminders, room availment, reminders tracking & therapist status/gender
try {
  const paymentCols = db.prepare("PRAGMA table_info(payments)").all().map((c) => c.name);
  if (!paymentCols.includes('discount_type')) {
    db.exec("ALTER TABLE payments ADD COLUMN discount_type TEXT DEFAULT 'None'");
  }
  if (!paymentCols.includes('discount_amount')) {
    db.exec("ALTER TABLE payments ADD COLUMN discount_amount REAL DEFAULT 0");
  }

  const apptCols = db.prepare("PRAGMA table_info(appointments)").all().map((c) => c.name);
  if (!apptCols.includes('reminded_at')) {
    db.exec("ALTER TABLE appointments ADD COLUMN reminded_at TEXT DEFAULT NULL");
  }
  if (!apptCols.includes('reminder_1h_sent')) {
    db.exec("ALTER TABLE appointments ADD COLUMN reminder_1h_sent INTEGER NOT NULL DEFAULT 0");
  }
  if (!apptCols.includes('reminder_30m_sent')) {
    db.exec("ALTER TABLE appointments ADD COLUMN reminder_30m_sent INTEGER NOT NULL DEFAULT 0");
  }
  if (!apptCols.includes('has_room')) {
    db.exec("ALTER TABLE appointments ADD COLUMN has_room INTEGER NOT NULL DEFAULT 0");
  }
  if (!apptCols.includes('room_fee')) {
    db.exec("ALTER TABLE appointments ADD COLUMN room_fee REAL NOT NULL DEFAULT 0");
  }

  const therapistCols = db.prepare("PRAGMA table_info(therapists)").all().map((c) => c.name);
  if (!therapistCols.includes('gender')) {
    db.exec("ALTER TABLE therapists ADD COLUMN gender TEXT DEFAULT 'female'");
  }
  if (!therapistCols.includes('is_absent')) {
    db.exec("ALTER TABLE therapists ADD COLUMN is_absent INTEGER NOT NULL DEFAULT 0");
  }
  if (!therapistCols.includes('role')) {
    db.exec("ALTER TABLE therapists ADD COLUMN role TEXT DEFAULT 'Therapist'");
  }
  if (!therapistCols.includes('shift_schedule')) {
    db.exec("ALTER TABLE therapists ADD COLUMN shift_schedule TEXT DEFAULT ''");
  }

  const invCols = db.prepare("PRAGMA table_info(inventory_items)").all().map((c) => c.name);
  if (!invCols.includes('status_alert')) {
    db.exec("ALTER TABLE inventory_items ADD COLUMN status_alert TEXT DEFAULT 'SAFE'");
  }
  if (!invCols.includes('unit_price')) {
    db.exec("ALTER TABLE inventory_items ADD COLUMN unit_price REAL DEFAULT 0");
  }
  if (!invCols.includes('delivery_date')) {
    db.exec("ALTER TABLE inventory_items ADD COLUMN delivery_date TEXT DEFAULT ''");
  }
  if (!invCols.includes('encoded_by')) {
    db.exec("ALTER TABLE inventory_items ADD COLUMN encoded_by TEXT DEFAULT ''");
  }

  const custCols = db.prepare("PRAGMA table_info(customers)").all().map((c) => c.name);
  if (!custCols.includes('control_no')) {
    db.exec("ALTER TABLE customers ADD COLUMN control_no TEXT DEFAULT ''");
  }

  const svcCols = db.prepare("PRAGMA table_info(services)").all().map((c) => c.name);
  if (!svcCols.includes('image_url')) {
    db.exec("ALTER TABLE services ADD COLUMN image_url TEXT DEFAULT ''");
  }

  if (!therapistCols.includes('photo_url')) {
    db.exec("ALTER TABLE therapists ADD COLUMN photo_url TEXT DEFAULT ''");
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS site_media (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );
  `);
} catch (_err) {
  // columns already exist
}

// Ensure SPARAYA Wellness & Beauty Center official staff/therapist roster is configured
try {
  const placeholderNames = ['Therapist 1', 'Therapist 2', 'Therapist 3', 'STEPHEN', 'PAUL', 'JEROME', 'JAME', 'DYLAN', 'KYLE', 'TERRENCE', 'QUEEN', 'ALLIAH', 'ROSE', 'ELLA', 'CHELSEA', 'CLAIRE'];
  const placeholders = placeholderNames.map(() => '?').join(',');
  db.prepare(`UPDATE appointments SET therapist_id = NULL WHERE therapist_id IN (SELECT id FROM therapists WHERE UPPER(name) IN (${placeholders}))`).run(...placeholderNames.map((n) => n.toUpperCase()));
  db.prepare(`UPDATE users SET therapist_id = NULL WHERE therapist_id IN (SELECT id FROM therapists WHERE UPPER(name) IN (${placeholders}))`).run(...placeholderNames.map((n) => n.toUpperCase()));
  db.prepare(`DELETE FROM therapists WHERE UPPER(name) IN (${placeholders}) OR name LIKE '%chynita%'`).run(...placeholderNames.map((n) => n.toUpperCase()));

  const sparayaStaff = [
    { name: 'MISS JANE', role: 'Head Therapist', shift: '4:00 PM - 12:00 MN', gender: 'female' },
    { name: 'MISS RR', role: 'Therapist', shift: '8:00 AM - 5:00 PM', gender: 'female' },
    { name: 'MISS KIT', role: 'Therapist', shift: '8:00 AM - 5:00 PM', gender: 'female' },
    { name: 'MISS SANVIRA', role: 'Therapist', shift: '8:00 AM - 5:00 PM', gender: 'female' },
    { name: 'MISS GWEN', role: 'Therapist / Nail Tech', shift: '11:00 AM - 8:00 PM', gender: 'female' },
    { name: 'MISS MELY', role: 'Therapist', shift: '8:00 AM - 5:00 PM', gender: 'female' },
    { name: 'MISS MARY', role: 'Therapist', shift: '4:00 PM - 12:00 MN', gender: 'female' },
    { name: 'SIR ALBERT', role: 'Therapist', shift: '4:00 PM - 12:00 MN', gender: 'male' },
    { name: 'MISS IRENE', role: 'Head Nail Tech', shift: '11:00 AM - 8:00 PM', gender: 'female' },
    { name: 'SIR DONG', role: 'Hair Stylist', shift: '8:00 AM - 5:00 PM', gender: 'male' }
  ];

  const findTherapist = db.prepare('SELECT id FROM therapists WHERE UPPER(name) = ?');
  const insertTherapist = db.prepare('INSERT INTO therapists (name, phone, gender, role, shift_schedule, is_absent, active) VALUES (?, ?, ?, ?, ?, 0, 1)');
  const updateTherapist = db.prepare('UPDATE therapists SET gender = ?, role = ?, shift_schedule = ?, active = 1 WHERE id = ?');

  for (const person of sparayaStaff) {
    const existing = findTherapist.get(person.name.toUpperCase());
    if (!existing) {
      insertTherapist.run(person.name, '', person.gender, person.role, person.shift);
    } else {
      updateTherapist.run(person.gender, person.role, person.shift, existing.id);
    }
  }
} catch (e) {
  console.error('Error synchronizing therapists:', e);
}

// Ensure SPARAYA inventory list (SPA-001 through SPA-081, without pre-filled dates) is populated
try {
  const sparayaInventory = [
    ['SPA-001', 'Massage Oil 1 Gal', 'Massage', 'gallons', 4, 0, 'SAFE', 2464],
    ['SPA-002', 'Body Scrub', 'Massage', 'gallon', 1, 0.25, 'SAFE', 387],
    ['SPA-003', 'Tissue', 'Comfort Room', 'pcs', 28, 0, 'SAFE', 0],
    ['SPA-004', 'Ginger Tea', 'Massage', 'pcs', 2, 0, 'SAFE', 0],
    ['SPA-005', 'Alcohol', 'Others', 'pcs', 1, 0.5, 'SAFE', 252],
    ['SPA-007', 'Facial Mask', 'Facial', 'pcs', 3, 0, 'SAFE', 289],
    ['SPA-008', 'Facial Wash', 'Facial', 'pc', 1, 0.5, 'SAFE', 0],
    ['SPA-009', 'Facial Wipes', 'Facial', 'pcs', 20, 0, 'SAFE', 0],
    ['SPA-010', 'Popsicle Stick', 'Waxing', 'pack', 2, 0.5, 'SAFE', 0],
    ['SPA-011', 'Facemask', 'Others', 'pcs', 100, 0, 'SAFE', 0],
    ['SPA-012', 'Vinyl Gloves Clear (Small)', 'Facial', 'pcs', 0, 0.25, 'SAFE', 0],
    ['SPA-013', 'Eyelash and Brow Tint 7ml Black', 'Eyelash Extension', 'ml', 7, 0, 'SAFE', 117],
    ['SPA-014', 'Johnson Baby Powder', 'Waxing', 'pc', 1, 0, 'SAFE', 0],
    ['SPA-015', 'Eyelash Tape', 'Eyelash Extension', 'pcs', 5, 0, 'SAFE', 113],
    ['SPA-016', 'YY - 14mm', 'Eyelash Extension', 'pc', 1, 0.5, 'SAFE', 0],
    ['SPA-017', 'YY - 13mm', 'Eyelash Extension', 'pc', 1, 0.5, 'SAFE', 0],
    ['SPA-018', 'YY - 12mm', 'Eyelash Extension', 'pc', 1, 0.5, 'SAFE', 513],
    ['SPA-019', '5D Eyelash Extension', 'Eyelash Extension', 'pc', 1, 0.5, 'SAFE', 513],
    ['SPA-020', '4D Eyelash Extension', 'Eyelash Extension', 'pc', 1, 0.5, 'SAFE', 513],
    ['SPA-021', '3D Eyelash Extension', 'Eyelash Extension', 'pc', 1, 0.5, 'SAFE', 513],
    ['SPA-022', 'Eye Patch', 'Eyelash Extension', 'pack', 1, 0, 'SAFE', 0],
    ['SPA-023', 'Colorless Regular', 'Nails', 'pcs', 3, 1, 'SAFE', 215],
    ['SPA-024', 'Gel Polish', 'Nails', 'pcs', 58, 10, 'SAFE', 0],
    ['SPA-025', 'Gel Cateye', 'Nails', 'pcs', 7, 5, 'SAFE', 0],
    ['SPA-026', 'Base Coat', 'Nails', 'pc', 1, 0.5, 'SAFE', 0],
    ['SPA-027', 'Top Coat', 'Nails', 'pc', 1, 0.5, 'SAFE', 302],
    ['SPA-028', 'Matte Coat', 'Nails', 'pc', 1, 0.5, 'SAFE', 0],
    ['SPA-029', 'Orly Polish', 'Nails', 'pcs', 6, 0.5, 'SAFE', 0],
    ['SPA-030', 'Regular Polish', 'Nails', 'pcs', 28, 0.5, 'SAFE', 0],
    ['SPA-031', 'Polish Remover 100ml', 'Nails', 'pc', 1, 0.5, 'SAFE', 0],
    ['SPA-032', 'Cuticle Tint 500ml', 'Nails', 'ml', 1000, 0.25, 'SAFE', 155],
    ['SPA-033', 'Nail Polish Solvent', 'Nails', 'pcs', 2, 0, 'SAFE', 0],
    ['SPA-034', 'Cuticle Remover 1 Gallon', 'Nails', 'gallon', 1, 0.25, 'SAFE', 304],
    ['SPA-035', 'Nail Buffer', 'Nails', 'pcs', 0, 3, 'SAFE', 162],
    ['SPA-036', 'Quick Dry', 'Nails', 'pcs', 2, 0, 'SAFE', 172],
    ['SPA-037', 'Nail File', 'Nails', 'set', 1, 0, 'SAFE', 0],
    ['SPA-038', 'Fabcon', 'Others', 'ml', 1500, 0, 'SAFE', 344],
    ['SPA-039', 'Zonrox', 'Others', 'pcs', 0, 0, 'SAFE', 0],
    ['SPA-040', 'Handwash', 'Others', 'gallon', 1, 0, 'SAFE', 293],
    ['SPA-041', 'Dishwashing', 'Others', 'liters', 2, 0, 'SAFE', 109],
    ['SPA-042', 'Detergent', 'Others', 'kilos', 3.6, 0, 'SAFE', 362],
    ['SPA-043', 'Disposable Panty', 'Wellness', 'pcs', 57, 0, 'SAFE', 332],
    ['SPA-044', '10.0 Lightest Blond', 'Hair Color', 'pcs', 2, 1, 'SAFE', 150],
    ['SPA-045', '8.0 Light Blond', 'Hair Color', 'pcs', 2, 0, 'SAFE', 194],
    ['SPA-046', '7.17 Chocolate Brown', 'Hair Color', 'pcs', 2, 0, 'SAFE', 170],
    ['SPA-047', '6.0 Dark Blond', 'Hair Color', 'pcs', 2, 0, 'ORDERED', 203],
    ['SPA-048', '3.0 Dark Brown', 'Hair Color', 'pcs', 2, 0, 'SAFE', 0],
    ['SPA-049', '5.0 Light Brown', 'Hair Color', 'pcs', 2, 1, 'ORDERED', 150],
    ['SPA-050', '6.17 Honey Tea Brown', 'Hair Color', 'pcs', 4, 0, 'SAFE', 445],
    ['SPA-051', 'Medium Brown', 'Hair Color', 'pcs', 0, 0, 'ORDERED', 0],
    ['SPA-052', '6.1 Dark Ash Blond', 'Hair Color', 'pcs', 0, 1, 'SAFE', 199],
    ['SPA-053', 'Ash Blond 10.13', 'Hair Color', 'pcs', 2, 0, 'SAFE', 150],
    ['SPA-054', 'Prolis 2 Treatment', 'Salon', 'pcs', 1, 0.5, 'SAFE', 3700],
    ['SPA-055', 'Prolis 1 Clarifying Shampoo', 'Salon', 'pcs', 1, 0.5, 'SAFE', 0],
    ['SPA-056', 'Shampoo', 'Salon', 'pcs', 0.5, 0, 'SAFE', 275],
    ['SPA-057', 'Hair Spa', 'Salon', 'liters', 2, 0.5, 'SAFE', 383],
    ['SPA-058', 'Oxidizer 6%', 'Salon', 'gram', 1, 0, 'ORDERED', 350],
    ['SPA-057B', 'Oxidizer 9%', 'Salon', 'gram', 1, 0, 'ORDERED', 0],
    ['SPA-058B', 'Oxidizer 12%', 'Salon', 'pcs', 1, 0, 'SAFE', 0],
    ['SPA-059', 'Bremod Rebond #1', 'Salon', 'pcs', 0, 0.75, 'SAFE', 462],
    ['SPA-060', 'Bremod Rebond #2', 'Salon', 'pcs', 1, 0, 'SAFE', 0],
    ['SPA-061', 'Ballpen', 'Office', 'pcs', 14, 0, 'SAFE', 0],
    ['SPA-062', 'Correction Tape', 'Office', 'pcs', 0, 0, 'SAFE', 167],
    ['SPA-063', 'Pentel Pen', 'Office', 'pcs', 0, 1, 'SAFE', 0],
    ['SPA-064', 'Highlighter', 'Office', 'pcs', 0, 1, 'SAFE', 0],
    ['SPA-065', 'Fastener', 'Office', 'box', 0, 1, 'SAFE', 0],
    ['SPA-066', 'Staple Wire', 'Office', 'box', 0, 0, 'SAFE', 0],
    ['SPA-067', 'Gloves Black Small', 'Wellness', 'pcs', 0, 0.5, 'ORDERED', 0],
    ['SPA-069', 'Organic Hair Color', 'Salon', 'pcs', 2, 0.5, 'SAFE', 271],
    ['SPA-070', 'Keratin Clarifying Shampoo', 'Salon', 'liter', 0, 1, 'SAFE', 0],
    ['SPA-071', 'Glue-Gel Sheer Colored', 'Nails', 'bottle', 1, 16, 'SAFE', 237],
    ['SPA-072', 'Trash Bag Black Large', 'Garbage', 'pcs', 10, 0, 'SAFE', 0],
    ['SPA-073', 'Trash Bag Black Extra Large', 'Garbage', 'pcs', 8, 0, 'SAFE', 0],
    ['SPA-074', 'Tape', 'Office', 'pcs', 0, 9, 'SAFE', 176],
    ['SPA-075', 'TKTX (Pampamanhid)', 'Warts Need', 'pc', 1, 10, 'SAFE', 193],
    ['SPA-076', 'Kids Shampoo', 'Japanese Headspa', 'bottle', 1, 0.25, 'SAFE', 346],
    ['SPA-077', 'Ear Candling', 'Wellness', 'pcs', 50, 5, 'SAFE', 263],
    ['SPA-078', 'Body Wash', 'Wellness', 'bottle', 0.5, 0, 'SAFE', 280],
    ['SPA-079', 'Merthiolate', 'Nails', 'liter', 1, 1, 'SAFE', 155],
    ['SPA-080', 'Dark Ash Blond 6.1', 'Salon', 'pcs', 2, 0, 'SAFE', 199],
    ['SPA-081', 'Wax', 'Waxing', 'pcs', 2, 1, 'SAFE', 0]
  ];

  const findInv = db.prepare('SELECT id FROM inventory_items WHERE sku = ? OR UPPER(name) = ?');
  const insertInv = db.prepare(`INSERT INTO inventory_items
    (sku, name, category, unit, quantity, minimum_quantity, status_alert, unit_price, delivery_date, encoded_by, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', 1)`);

  // Clean up old test inventory records without SKU
  db.exec("DELETE FROM stock_movements WHERE item_id IN (SELECT id FROM inventory_items WHERE sku = '' AND LOWER(name) = 'pampadulas')");
  db.exec("DELETE FROM inventory_items WHERE sku = '' AND LOWER(name) = 'pampadulas'");

  for (const [sku, name, category, unit, qty, minQty, statusAlert, price] of sparayaInventory) {
    if (!findInv.get(sku, name.toUpperCase())) {
      insertInv.run(sku, name, category, unit, qty, minQty, statusAlert, price);
    }
  }
} catch (e) {
  console.error('Error synchronizing inventory:', e);
}

// Ensure all SPARAYA Wellness & Beauty Center services exist and are active
try {
  const sparayaServices = [
    // Early Bird & Evening Signatures
    ['Early Bird Signature Tranquility (8-10 AM)', 'Special morning promo: 60 minutes Signature Tranquility Massage experience.', 149, 60],
    ['Early Bird Signature Tranquility (10-12 NN)', 'Midday special promo: 60 minutes Signature Tranquility Massage.', 199, 60],
    ['Early Bird Signature Tranquility (12-3 PM)', 'Afternoon promo: 60 minutes Signature Tranquility Massage.', 299, 60],
    ['Evening Signature Experience (60 Mins)', 'Includes your choice of Ventosa Therapy or Double Hot Stone. Pure tranquil relaxation.', 399, 60],
    ['Evening Signature Experience (90 Mins)', '90-minute evening experience with Ventosa Therapy or Double Hot Stone.', 599, 90],
    ['Evening Signature Experience (120 Mins)', 'Full 2 hours evening experience with Ventosa Therapy or Double Hot Stone.', 699, 120],
    
    // Packages & Rituals
    ['SPARAYA Wellness Package (All-in-One)', '90 mins Touch of Sparaya Full Body Massage + 15 mins Sauna + Full Body Scrub.', 999, 120],

    // Restorative Massage Rituals
    ['Head & Neck Back Relief (30 Mins)', 'Targeted tension release for tired head, neck, and upper back muscles.', 249, 30],
    ['Head & Neck Back Relief (60 Mins)', 'Comprehensive 1-hour relief for chronic neck, shoulder, and back tension.', 299, 60],
    ['Hand Reflexology (30 Mins)', 'Targeted acupressure pressure points for tired palms and arms.', 300, 30],
    ['Hand Reflexology (60 Mins)', 'Comprehensive 1-hour hand and arm restorative therapy.', 400, 60],
    ['Foot Reflexology (30 Mins)', 'Authentic reflex zone therapy to relieve bodily fatigue.', 300, 30],
    ['Foot Reflexology (60 Mins)', 'Full 60-minute therapeutic foot reflexology.', 600, 60],

    // Japanese Headspa
    ['Japanese Headspa Experience (40 Mins)', 'Signature water-halo scalp cleanse, steam mist, and soothing head massage.', 999, 40],
    ['Japanese Headspa with Ritual Facial', 'Deep scalp renewal combined with an invigorating custom facial ritual.', 1249, 70],
    ['Japanese Headspa with Facial & Foot Therapy', 'The complete crown-to-toe relaxation: Headspa, Facial, and Foot Therapy.', 1499, 90],
    ['Japanese Headspa with Facial & Diamond Peel', 'Luxurious headspa treatment paired with deep diamond peel skin resurfacing.', 1699, 90],

    // Facial Rituals & Skin
    ['Essential Facial Ritual', 'Deep cleansing facial with gentle extraction (pricking).', 249, 45],
    ['Radiance Facial Ritual', 'Basic facial, facial mask, and LED Face Therapy with whitening benefits.', 499, 60],
    ['Luminous Renewal Facial Ritual', 'Basic facial, Diamond Peel, facial mask, and LED Face Therapy.', 699, 75],
    ['Unlimited Warts Removal (Face & Neck)', 'Comprehensive cauterization removal for clear, smooth skin.', 1999, 60],
    ['Warts Removal (1st 30pcs)', 'Specialized treatment for the first 30 individual warts.', 500, 30],

    // Specialty & Add-ons
    ['Ventosa Therapy (Add-on)', 'Traditional cupping therapy to relieve coldness and muscle stiffness.', 199, 30],
    ['Back Hot Stone (Add-on)', 'Heated basalt stones applied to relieve localized back tension.', 99, 20],
    ['Double Hot Stone (Add-on)', 'Warm volcanic basalt stone treatment along the full back and spine.', 199, 30],
    ['Iteracare Treatment (Add-on)', 'Terahertz frequency light and heat energy therapy for deep cellular relief.', 349, 30],
    ['Ear Candling', 'Gentle holistic ear cleansing that promotes relaxation and relieves pressure.', 150, 30],

    // Nails, Lashes & Waxing
    ['Classic Manicure', 'Careful cuticle grooming, nail shaping, and clean polish.', 170, 30],
    ['Classic Pedicure', 'Foot nail care, cuticle cleansing, and soothing polish.', 199, 30],
    ['Footspa Classic', 'Relaxing foot scrub, soak, and callus softening.', 249, 45],
    ['Wellness Combo (Mani + Pedi + Footspa)', 'All-in-one foot and nail renewal package.', 599, 75],
    ['Gel Manicure', 'Long-lasting chip-free gel nail polish application.', 499, 45],
    ['Soft Gel Extension', 'Full natural-looking gel nail extensions.', 1299, 90],
    ['Classic Lashes', 'Natural single lash extension for everyday elegance.', 499, 60],
    ['Volume Lashes', 'Fuller, glamorous multi-lash fan extensions.', 799, 90],
    ['Eyelash Perming with Tint', 'Lash curl lift and tinting treatment for wide, awake eyes.', 499, 45],
    ['Underarm Waxing', 'Clean and gentle hot wax hair removal.', 399, 20],
    ['Brazilian Wax', 'Full intimate hair removal with soothing post-wax serum.', 899, 45]
  ];

  const findSvc = db.prepare('SELECT id FROM services WHERE UPPER(name) = ?');
  const insertSvc = db.prepare('INSERT INTO services (name, description, price, duration_minutes, active) VALUES (?, ?, ?, ?, 1)');
  const updateSvc = db.prepare('UPDATE services SET price = ?, duration_minutes = ?, active = 1 WHERE UPPER(name) = ?');

  for (const [name, desc, price, dur] of sparayaServices) {
    const row = findSvc.get(name.toUpperCase());
    if (!row) {
      insertSvc.run(name, desc, price, dur);
    } else {
      updateSvc.run(price, dur, name.toUpperCase());
    }
  }

  // Deactivate removed standalone Sauna, Body Scrub, and Foot Wellness items while keeping historical records intact
  const deactivatedServices = [
    'SAUNA SESSION (15 MINS)',
    'BODY SCRUB (EXFOLIATE NATURAL SALTS)',
    'FOOT WELLNESS (30 MINS)',
    'FOOT WELLNESS (60 MINS)'
  ];
  const deactivateStmt = db.prepare('UPDATE services SET active = 0 WHERE UPPER(name) = ?');
  for (const removedName of deactivatedServices) {
    deactivateStmt.run(removedName);
  }
} catch (e) {
  console.error('Error synchronizing services:', e);
}

// Ensure SPARAYA Business Owner exists as default user
try {
  db.exec("DELETE FROM users WHERE email LIKE '%admin%' OR role = 'admin'");
  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (existingUsers === 0) {
    const insertUser = db.prepare(`INSERT INTO users (full_name,email,password_hash,role,therapist_id) VALUES (?,?,?,?,?)`);
    const hash = (password) => bcrypt.hashSync(password, 12);
    insertUser.run('Katrina May Bardos Llanera', 'owner@sparaya.com', hash('Sparaya@2026'), 'owner', null);
  } else {
    db.prepare("UPDATE users SET full_name = 'Katrina May Bardos Llanera' WHERE role = 'owner' AND full_name IN ('Sparaya Owner', 'Business Owner')").run();
  }
} catch (e) {
  console.error('Error synchronizing users:', e);
}

module.exports = db;
