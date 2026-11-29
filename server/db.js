const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const configuredPath = process.env.DB_PATH || path.join(__dirname, 'data', '2hands.sqlite');
const dbPath = path.isAbsolute(configuredPath)
  ? configuredPath
  : path.resolve(__dirname, '..', configuredPath);
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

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
} catch (_err) {
  // columns already exist
}

// Ensure the exact WJ Wellness Spa therapist roster exists and is configured
try {
  const maleTherapists = ['STEPHEN', 'PAUL', 'JEROME', 'JAME', 'DYLAN', 'KYLE', 'TERRENCE'];
  const femaleTherapists = ['QUEEN', 'ALLIAH', 'ROSE', 'ELLA', 'CHELSEA', 'CLAIRE'];

  const findTherapist = db.prepare('SELECT id FROM therapists WHERE UPPER(name) = ?');
  const insertTherapist = db.prepare('INSERT INTO therapists (name, phone, gender, is_absent, active) VALUES (?, ?, ?, 0, 1)');
  const updateTherapist = db.prepare('UPDATE therapists SET gender = ?, active = 1 WHERE UPPER(name) = ?');

  // Permanently purge any old numbered therapists ("Therapist 1", "Therapist 2", etc.) or test records
  db.exec("DELETE FROM therapists WHERE name LIKE 'Therapist %' OR name LIKE '%chynita%'");

  for (const name of maleTherapists) {
    const row = findTherapist.get(name);
    if (!row) {
      insertTherapist.run(name, '', 'male');
    } else {
      updateTherapist.run('male', name);
    }
  }

  for (const name of femaleTherapists) {
    const row = findTherapist.get(name);
    if (!row) {
      insertTherapist.run(name, '', 'female');
    } else {
      updateTherapist.run('female', name);
    }
  }
} catch (e) {
  console.error('Error synchronizing therapists:', e);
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
    ['Body Scrub (Exfoliate Natural Salts)', 'Experience the art of self care with purifying natural exfoliating body salts.', 399, 45],
    ['Sauna Session (15 Mins)', '15-minute soothing detoxifying sauna experience.', 199, 15],

    // Restorative Massage Rituals
    ['Head & Neck Back Relief (30 Mins)', 'Targeted tension release for tired head, neck, and upper back muscles.', 249, 30],
    ['Head & Neck Back Relief (60 Mins)', 'Comprehensive 1-hour relief for chronic neck, shoulder, and back tension.', 299, 60],
    ['Foot Wellness (30 Mins)', 'Refreshing acupressure foot soak and relaxing massage.', 199, 30],
    ['Foot Wellness (60 Mins)', 'Deep 60-minute relaxing foot massage and circulation therapy.', 249, 60],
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
    insertUser.run('Sparaya Owner', 'owner@sparaya.com', hash('Sparaya@2026'), 'owner', null);
  }
} catch (e) {
  console.error('Error synchronizing users:', e);
}

module.exports = db;
