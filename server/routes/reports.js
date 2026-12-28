// Finances and the activity log
const { Router } = require('express');
const db = require('../db');
const { requireAdmin } = require('../auth');
const { cents, check, handle, isAmount } = require('../http');

const router = Router();

router.get('/finances', requireAdmin, handle(async () => {
  const [summary, pendingPayments, recentExpenses] = await Promise.all([
    db.get('SELECT Revenue AS revenue, Cost AS cost, PaymentPending AS paymentPending, CashFlow AS cashFlow FROM Finances WHERE Id = 1'),
    db.all('SELECT Id AS purchaseId, SupplierName AS supplierName, Pending AS amountPending, Timestamp AS purchaseDate FROM PurchaseStock WHERE Pending > 0 ORDER BY Timestamp DESC'),
    db.all('SELECT Id AS purchaseId, Timestamp AS date, SupplierName AS supplier, SKU, ItemName, Count, Cost, AmountPaid FROM PurchaseStock ORDER BY Timestamp DESC LIMIT 20'),
  ]);
  return { summary, pendingPayments, recentExpenses };
}));

// Record a payment towards a purchase
router.put('/finances/payment', requireAdmin, handle(async req => {
  const { purchaseId, amountPaid } = req.body;
  check(purchaseId && isAmount(amountPaid) && amountPaid > 0, 'Enter an amount above zero');
  await db.transaction(async tx => {
    const purchase = await tx.get('SELECT Cost, AmountPaid FROM PurchaseStock WHERE Id = ?', [purchaseId]);
    check(purchase, 'Purchase not found', 404);
    const paid = cents(purchase.AmountPaid + amountPaid);
    check(paid <= purchase.Cost, 'That is more than is still owed');
    await tx.run('UPDATE PurchaseStock SET AmountPaid = ? WHERE Id = ?', [paid, purchaseId]);
    await tx.run('UPDATE Finances SET PaymentPending = (SELECT COALESCE(SUM(Pending), 0) FROM PurchaseStock) WHERE Id = 1');
    await db.log(tx, req.user, `Recorded payment for purchase ${purchaseId} amount ${amountPaid}`);
  });
  return { message: 'Payment recorded' };
}));

router.get('/logs', requireAdmin, handle(async req => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 1000);
  return {
    data: await db.all('SELECT Id AS id, Name AS name, Role AS role, Action AS action, Timestamp AS timestamp FROM Log ORDER BY Timestamp DESC, Id DESC LIMIT ?', [limit]),
  };
}));

module.exports = router;
