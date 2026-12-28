// Loyalty customers, and the users who can sign in
const { Router } = require('express');
const db = require('../db');
const { hashPassword, requireAuth, requireAdmin } = require('../auth');
const { check, handle } = require('../http');

const router = Router();

/* ---------- Customers ---------- */

router.get('/customers', requireAuth, handle(async () => ({
  data: await db.all('SELECT CustId AS custId, Name AS name, Phone AS phone, Email AS email, LoyaltyPoints AS loyaltyPoints, MemberSince AS memberSince FROM LoyaltyCustomers ORDER BY LoyaltyPoints DESC'),
})));

router.post('/customers', requireAuth, handle(async req => {
  const { name, phone, email } = req.body;
  check(name, 'Name is required');
  const { lastID } = await db.run('INSERT INTO LoyaltyCustomers (Name, Phone, Email) VALUES (?, ?, ?)', [name, phone || null, email || null]);
  await db.log(db, req.user, `Created customer: ${name} id ${lastID}`);
  return { message: 'Customer added', custId: lastID };
}, 201));

router.delete('/customers/:id', requireAdmin, handle(async req => {
  const { id } = req.params;
  const { changes } = await db.run('DELETE FROM LoyaltyCustomers WHERE CustId = ?', [id]);
  check(changes, 'Customer not found', 404);
  await db.log(db, req.user, `Deleted customer ${id}`);
  return { message: 'Customer deleted' };
}));

/* ---------- Users ---------- */

router.get('/users', requireAdmin, handle(async () => ({
  data: await db.all('SELECT Id AS id, Name AS name, Username AS username, Role AS role FROM User ORDER BY Id'),
})));

// Only Sales accounts can be added
router.post('/users', requireAdmin, handle(async req => {
  const { name, username, password, role } = req.body;
  check(name && username && password, 'Name, username and password are required');
  check(role === 'Sales', "Role must be 'Sales'");
  check(!await db.get('SELECT Id FROM User WHERE Username = ?', [username]), 'Username already exists');
  const { lastID } = await db.run('INSERT INTO User (Name, Role, Username, Password) VALUES (?, ?, ?, ?)', [name, role, username, await hashPassword(String(password))]);
  await db.log(db, req.user, `Created user: ${username} (${role})`);
  return { message: 'User created', userId: lastID };
}, 201));

// The signed-in admin can't be deleted, so there is always at least one left
router.delete('/users/:id', requireAdmin, handle(async req => {
  const id = Number(req.params.id);
  check(id !== req.user.id, 'You can\'t delete your own account');
  const { changes } = await db.run('DELETE FROM User WHERE Id = ?', [id]);
  check(changes, 'User not found', 404);
  await db.log(db, req.user, `Deleted user id ${id}`);
  return { message: 'User deleted' };
}));

module.exports = router;
