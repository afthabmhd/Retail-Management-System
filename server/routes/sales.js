const { Router } = require('express');
const db = require('../db');
const { requireAuth } = require('../auth');
const { cents, check, handle, isCount } = require('../http');

const router = Router();
const PAYMENT_METHODS = ['Cash', 'Card', 'UPI', 'Mobile Wallet'];
const SORT_COLUMNS = ['Timestamp', 'FinalPrice', 'Price', 'ItemName', 'Category', 'SalesRepName', 'Id'];
const MAX_ROWS = 1000;
const POINT_VALUE = 0.1; // 10 points are worth 1

// ?q= matches the sale number, ?sort= is "Column:asc" or "Column:desc"
router.get('/sales', requireAuth, handle(async req => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), MAX_ROWS);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
  const [column, direction] = String(req.query.sort || '').split(':');
  const orderBy = SORT_COLUMNS.includes(column) ? column : 'Timestamp';
  const order = direction === 'asc' ? 'ASC' : 'DESC';
  const q = String(req.query.q || '').trim();
  const where = q ? 'WHERE CAST(Id AS TEXT) LIKE ?' : '';
  const params = q ? [`%${q}%`] : [];

  const [{ total }, data] = await Promise.all([
    db.get(`SELECT COUNT(*) AS total FROM Sales ${where}`, params),
    db.all(`SELECT * FROM Sales ${where} ORDER BY ${orderBy} ${order}, Id ${order} LIMIT ? OFFSET ?`, [...params, limit, offset]),
  ]);
  return { data, total, limit, offset };
}));

// Shares a discount across amounts by value. Rounding never pushes one below zero,
// and the shares always add up to the discount.
function shareDiscount(amounts, discount) {
  const subtotal = amounts.reduce((sum, amount) => sum + amount, 0);
  let amountSoFar = 0;
  let sharedSoFar = 0;
  return amounts.map((amount, i) => {
    amountSoFar += amount;
    const upToHere = i === amounts.length - 1 ? discount : cents(subtotal && discount * (amountSoFar / subtotal));
    const share = cents(upToHere - sharedSoFar);
    sharedSoFar = upToHere;
    return share;
  });
}

// Complete a sale. The client says what was sold and how many points to use; prices, the
// discount and the sales rep are worked out here. expectedTotal is what the customer was shown.
router.post('/sales', requireAuth, handle(async req => {
  const { items, customerId = null, paymentMethod = 'Cash', expectedTotal } = req.body;
  const points = req.body.pointsApplied || 0;
  check(PAYMENT_METHODS.includes(paymentMethod), 'Choose a payment method');
  check(Array.isArray(items) && items.length, 'The cart is empty');
  check(items.every(item => typeof item?.SKU === 'string' && isCount(item.quantity)), 'Every item needs a quantity that is a whole number above zero');
  check(points === 0 || isCount(points), 'Points must be a whole number above zero');
  check(!points || customerId, 'Choose a loyalty customer to use points');

  const result = await db.transaction(async tx => {
    if (customerId) {
      const customer = await tx.get('SELECT LoyaltyPoints FROM LoyaltyCustomers WHERE CustId = ?', [customerId]);
      check(customer, 'Customer not found');
      check(customer.LoyaltyPoints >= points, 'Not enough loyalty points');
    }

    const lines = [];
    for (const { SKU, quantity } of items) {
      const stock = await tx.get("SELECT * FROM Inventory WHERE SKU = ? AND Location = 'Store'", [SKU]);
      check(stock, `${SKU} is not in the store`);
      check(stock.Count >= quantity, `Only ${stock.Count} of ${stock.ItemName} in stock`);
      await tx.run("UPDATE Inventory SET Count = Count - ?, LastModified = CURRENT_TIMESTAMP WHERE SKU = ? AND Location = 'Store'", [quantity, SKU]);
      lines.push({ ...stock, quantity, amount: cents(stock.Price * quantity) });
    }

    const subtotal = cents(lines.reduce((sum, line) => sum + line.amount, 0));
    const discount = cents(points * POINT_VALUE);
    check(discount <= subtotal, 'The points are worth more than the sale');
    const total = cents(subtotal - discount);
    check(expectedTotal === undefined || Math.abs(expectedTotal - total) < 0.005, 'Prices have changed. Check the cart and try again', 409);

    const shares = shareDiscount(lines.map(line => line.amount), discount);
    for (const [i, line] of lines.entries()) {
      await tx.run('INSERT INTO Sales (SalesRepName, SKU, Category, ItemName, Quantity, Price, PaymentMethod, CustomerId, PointsApplied, Discount, FinalPrice) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [req.user.name, line.SKU, line.Category, line.ItemName, line.quantity, line.amount, paymentMethod, customerId, (i === 0 && points) || null, shares[i], cents(line.amount - shares[i])]);
    }

    // 1 point for each whole unit of currency spent
    if (customerId) await tx.run('UPDATE LoyaltyCustomers SET LoyaltyPoints = LoyaltyPoints - ? + ? WHERE CustId = ?', [points, Math.floor(total), customerId]);
    await tx.run('UPDATE Finances SET Revenue = Revenue + ? WHERE Id = 1', [total]);
    await db.log(tx, req.user, `Sale: SAR ${total.toFixed(2)} via ${paymentMethod}${customerId ? ` (Customer #${customerId})` : ''}`);
    return { total, discount };
  });
  return { message: 'Sale completed', pointsApplied: points, ...result };
}, 201));

module.exports = router;
