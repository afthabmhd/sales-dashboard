const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');

const DB_PATH = path.join(__dirname, 'database.db');

function openDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return new sqlite3.Database(DB_PATH);
}

async function runSql(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

async function getSql(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

async function allSql(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function init() {
  const db = openDb();

  // Create tables using exact schema from DATABASE_SCHEMA.md
  const stmts = [
    `CREATE TABLE IF NOT EXISTS Inventory (
      SKU TEXT PRIMARY KEY,
      Category TEXT NOT NULL,
      ItemName TEXT NOT NULL,
      Count INTEGER NOT NULL DEFAULT 0 CHECK(Count >= 0),
      Location TEXT NOT NULL CHECK(Location IN ('Store', 'Warehouse')),
      Price REAL NOT NULL CHECK(Price >= 0),
      SupplierName TEXT NOT NULL,
      LastModified DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,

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
      Price REAL NOT NULL,
      Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      CustomerId INTEGER,
      PointsApplied INTEGER,
      Discount REAL DEFAULT 0,
      FinalPrice REAL NOT NULL,
      FOREIGN KEY (SKU) REFERENCES Inventory(SKU),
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
      Timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (SKU) REFERENCES Inventory(SKU)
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
    );`,

    `CREATE TABLE IF NOT EXISTS Settings (
      Id INTEGER PRIMARY KEY CHECK(Id = 1),
      CompanyName TEXT DEFAULT 'Sales Dashboard',
      LastModified DATETIME DEFAULT CURRENT_TIMESTAMP
    );`
  ];

  try {
    // Run in serialized mode to ensure order
    await new Promise((resolve, reject) => {
      db.serialize(async () => {
        try {
          for (const s of stmts) {
            await runSql(db, s);
          }

          // Ensure Finances row exists (Id = 1)
          const row = await getSql(db, 'SELECT Id FROM Finances WHERE Id = 1');
          if (!row) {
            await runSql(db, 'INSERT INTO Finances (Id, Revenue, Cost, PaymentPending) VALUES (1, 0, 0, 0);');
          }

          // Ensure Settings row exists (Id = 1)
          const settings = await getSql(db, 'SELECT Id FROM Settings WHERE Id = 1');
          if (!settings) {
            await runSql(db, 'INSERT INTO Settings (Id, CompanyName) VALUES (1, ?);', ['Sales Dashboard']);
          }

          // Ensure at least one Admin exists; if not, create default admin
          const admin = await getSql(db, "SELECT * FROM User WHERE Role = 'Admin' LIMIT 1");
          if (!admin) {
            const defaultPw = process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123';
            const saltRounds = 10;
            const hash = await bcrypt.hash(defaultPw, saltRounds);
            await runSql(db, 'INSERT INTO User (Name, Role, Username, Password) VALUES (?, ?, ?, ?);', ['Administrator', 'Admin', 'admin', hash]);
            console.log('Created default admin user with username `admin`.');
            if (!process.env.ADMIN_DEFAULT_PASSWORD) {
              console.warn('No ADMIN_DEFAULT_PASSWORD set — default admin password is `Admin@123`. Change it immediately.');
            }
          }

          resolve();
        } catch (e) {
          reject(e);
        }
      });
    });
  } finally {
    db.close();
  }
}

module.exports = {
  DB_PATH,
  init,
  openDb,
  runSql,
  getSql,
  allSql
};
