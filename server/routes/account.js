const { Router } = require('express');
const db = require('../db');
const auth = require('../auth');
const { countAttempt } = require('../attempts');
const { check, handle } = require('../http');

const router = Router();
const isText = value => typeof value === 'string' && value !== '';

router.post('/login', handle(async req => {
  const { username, password } = req.body;
  check(isText(username) && isText(password), 'Username and password required');
  const clearAttempts = countAttempt(req, username);
  const user = await db.get('SELECT * FROM User WHERE Username = ?', [username]);
  check(user && await auth.comparePassword(password, user.Password), 'Invalid credentials', 401);
  clearAttempts();
  const me = { id: user.Id, name: user.Name, username: user.Username, role: user.Role };
  await db.log(db, me, 'Logged in');
  return { token: auth.generateToken(user), user: me };
}));

// Tokens aren't stored, so this only records the sign-out
router.post('/logout', auth.requireAuth, handle(async req => {
  await db.log(db, req.user, 'Logged out');
  return { message: 'Logged out' };
}));

// Change your own password
router.put('/password', auth.requireAuth, handle(async req => {
  const { currentPassword, newPassword } = req.body;
  check(isText(currentPassword) && isText(newPassword), 'Enter your current and new password');
  check(newPassword.length >= 8, 'The new password needs at least 8 characters');
  check(Buffer.byteLength(newPassword) <= 72, 'The new password is too long'); // bcrypt ignores the rest
  const user = await db.get('SELECT * FROM User WHERE Id = ?', [req.user.id]);
  check(user, 'User not found', 404);
  const clearAttempts = countAttempt(req, user.Username);
  check(await auth.comparePassword(currentPassword, user.Password), 'The current password is wrong');
  clearAttempts();
  await db.run('UPDATE User SET Password = ? WHERE Id = ?', [await auth.hashPassword(newPassword), user.Id]);
  await db.log(db, req.user, 'Changed password');
  return { message: 'Password changed' };
}));

module.exports = router;
