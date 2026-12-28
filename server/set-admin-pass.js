// Resets the password of the "admin" account, for when nobody can sign in.
// Usage: node server/set-admin-pass.js <new-password>
const bcrypt = require('bcrypt');
const db = require('./db');

async function main() {
  const password = process.argv[2];
  if (!password) throw new Error('Usage: node server/set-admin-pass.js <new-password>');
  const { changes } = await db.run("UPDATE User SET Password = ? WHERE Username = 'admin'", [await bcrypt.hash(password, 10)]);
  if (!changes) throw new Error('There is no "admin" account.');
  console.log('Password changed for "admin".');
}

main().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
