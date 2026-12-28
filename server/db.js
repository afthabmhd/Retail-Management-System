const path = require('path');
const sqlite3 = require('sqlite3');
const bcrypt = require('bcrypt');

const DB_PATH = path.join(__dirname, 'database.db');

// Opens a connection whose run, get and all return promises
function openDb() {
  const connection = new sqlite3.Database(DB_PATH);
  connection.configure('busyTimeout', 5000); // wait for another write to finish instead of failing
  const call = method => (sql, params = []) => new Promise((resolve, reject) => {
    connection[method](sql, params, function done(err, result) {
      if (err) reject(err);
      else resolve(method === 'run' ? this : result);
    });
  });
  return { run: call('run'), get: call('get'), all: call('all'), close: () => connection.close() };
}

// One connection is kept open for everything outside a transaction
let shared;
const main = () => (shared ??= openDb());
const run = (sql, params) => main().run(sql, params);
const get = (sql, params) => main().get(sql, params);
const all = (sql, params) => main().all(sql, params);

// Runs fn(tx) on a connection of its own, so requests can't end up in each other's transaction
async function transaction(fn) {
  const tx = openDb();
  try {
    await tx.run('BEGIN IMMEDIATE');
    try {
      const result = await fn(tx);
      await tx.run('COMMIT');
      return result;
    } catch (e) {
      await tx.run('ROLLBACK');
      throw e;
    }
  } finally {
    tx.close();
  }
}

// Adds a line to the activity log. `on` is this module, or a transaction.
function log(on, user, action) {
  return on.run('INSERT INTO Log (Name, Role, Action) VALUES (?, ?, ?)', [user.name, user.role, action]);
}

/* ---------- Schema ---------- */

// One row per item per location, so an item can be in the store and the warehouse at once.
const INVENTORY_COLUMNS = `(
      SKU TEXT NOT NULL,
      Category TEXT NOT NULL,
      ItemName TEXT NOT NULL,
      Count INTEGER NOT NULL DEFAULT 0 CHECK(Count >= 0),
      Location TEXT NOT NULL CHECK(Location IN ('Store', 'Warehouse')),
      Price REAL NOT NULL CHECK(Price >= 0),
      SupplierName TEXT NOT NULL,
      LastModified DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (SKU, Location)
    )`;

// Databases made before stock was tracked per location have SKU alone as the key.
async function migrateInventoryKey() {
  const columns = await all('PRAGMA table_info(Inventory)');
  if (columns.find(c => c.name === 'Location').pk > 0) return;

  const backup = path.join(path.dirname(DB_PATH), `database.before-location-key.${Date.now()}.db`);
  await run('VACUUM INTO ?', [backup]);
  const names = 'SKU, Category, ItemName, Count, Location, Price, SupplierName, LastModified';
  await transaction(async tx => {
    await tx.run(`CREATE TABLE Inventory_new ${INVENTORY_COLUMNS}`);
    await tx.run(`INSERT INTO Inventory_new (${names}) SELECT ${names} FROM Inventory`);
    await tx.run('DROP TABLE Inventory');
    await tx.run('ALTER TABLE Inventory_new RENAME TO Inventory');
  });
  console.log(`Inventory now tracks stock per location. Backup of the old database: ${backup}`);
}

// Sales made before these columns existed keep them empty: the real values were never stored.
async function addSalesColumns() {
  const names = (await all('PRAGMA table_info(Sales)')).map(c => c.name);
  if (!names.includes('Quantity')) await run('ALTER TABLE Sales ADD COLUMN Quantity INTEGER');
  if (!names.includes('PaymentMethod')) await run('ALTER TABLE Sales ADD COLUMN PaymentMethod TEXT');
}

const TABLES = [
  `CREATE TABLE IF NOT EXISTS Inventory ${INVENTORY_COLUMNS};`,

  `CREATE TABLE IF NOT EXISTS LoyaltyCustomers (
    CustId INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Phone TEXT,
    Email TEXT,
    LoyaltyPoints INTEGER DEFAULT 0 CHECK(LoyaltyPoints >= 0),
    MemberSince DATETIME DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS Sales (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    SalesRepName TEXT NOT NULL,
    SKU TEXT NOT NULL,
    Category TEXT NOT NULL,
    ItemName TEXT NOT NULL,
    Quantity INTEGER,
    Price REAL NOT NULL,
    PaymentMethod TEXT,
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    CustomerId INTEGER,
    PointsApplied INTEGER,
    Discount REAL DEFAULT 0,
    FinalPrice REAL NOT NULL,
    FOREIGN KEY (CustomerId) REFERENCES LoyaltyCustomers(CustId)
  );`,

  `CREATE TABLE IF NOT EXISTS PurchaseStock (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    SKU TEXT NOT NULL,
    Category TEXT NOT NULL,
    ItemName TEXT NOT NULL,
    Count INTEGER NOT NULL CHECK(Count > 0),
    Location TEXT NOT NULL CHECK(Location IN ('Store', 'Warehouse')),
    SupplierName TEXT NOT NULL,
    Cost REAL NOT NULL CHECK(Cost >= 0),
    AmountPaid REAL DEFAULT 0 CHECK(AmountPaid >= 0),
    Pending REAL GENERATED ALWAYS AS (Cost - AmountPaid) STORED,
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS Finances (
    Id INTEGER PRIMARY KEY CHECK(Id = 1),
    Revenue REAL DEFAULT 0,
    Cost REAL DEFAULT 0,
    PaymentPending REAL DEFAULT 0,
    CashFlow REAL GENERATED ALWAYS AS (Revenue - Cost) STORED
  );`,

  `CREATE TABLE IF NOT EXISTS User (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Role TEXT NOT NULL CHECK(Role IN ('Admin', 'Sales')),
    Username TEXT NOT NULL UNIQUE,
    Password TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS Log (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    Name TEXT NOT NULL,
    Role TEXT NOT NULL,
    Action TEXT NOT NULL,
    Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );`
];

// Sales and activity are read newest first
const INDEXES = [
  'CREATE INDEX IF NOT EXISTS SalesByTime ON Sales (Timestamp)',
  'CREATE INDEX IF NOT EXISTS LogByTime ON Log (Timestamp)',
];

// Creates what's missing and brings older databases up to date
async function init() {
  for (const sql of TABLES) await run(sql);
  await migrateInventoryKey();
  await addSalesColumns();
  for (const sql of INDEXES) await run(sql);
  await run('INSERT OR IGNORE INTO Finances (Id) VALUES (1)');

  if (!await get("SELECT Id FROM User WHERE Role = 'Admin'")) {
    const password = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123';
    await run('INSERT INTO User (Name, Role, Username, Password) VALUES (?, ?, ?, ?)', ['Administrator', 'Admin', 'admin', await bcrypt.hash(password, 10)]);
    console.log('Created the first admin account, with the username "admin".');
    if (!process.env.ADMIN_DEFAULT_PASSWORD) console.warn('Its password is the default, Admin@123. Change it now.');
  }
}

module.exports = { init, openDb, run, get, all, transaction, log };
