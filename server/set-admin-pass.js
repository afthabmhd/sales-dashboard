#!/usr/bin/env node
// set-admin-pass.js
// Usage: node set-admin-pass.js <new-password>
// Safely updates the `admin` user's password in the SQLite database using bcrypt.

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

const newPw = process.argv[2];
if (!newPw) {
  console.error('Usage: node set-admin-pass.js <new-password>');
  process.exit(1);
}

const dbPath = path.join(__dirname, 'database.db');

(async () => {
  try {
    const hash = await bcrypt.hash(newPw, 10);
    const db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE, (err) => {
      if (err) {
        console.error('Failed to open DB:', err.message);
        process.exit(1);
      }
    });

    db.run('UPDATE User SET Password = ? WHERE Username = ?', [hash, 'admin'], function (err) {
      if (err) {
        console.error('DB error:', err.message);
        db.close();
        process.exit(1);
      }

      if (this.changes === 0) {
        console.warn('No rows updated. There may be no `admin` user.');
      } else {
        console.log('Admin password updated for user `admin`.');
      }

      db.close();
      process.exit(0);
    });
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
