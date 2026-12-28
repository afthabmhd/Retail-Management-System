const { Router } = require('express');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../auth');
const { cents, check, handle, isAmount, isCount } = require('../http');

const router = Router();
const FIELDS = ['ItemName', 'Category', 'Count', 'Location', 'Price', 'SupplierName'];
const isLocation = value => value === 'Store' || value === 'Warehouse';
const LOCATION_MESSAGE = "Location must be 'Store' or 'Warehouse'";

// Adds units to an item in one location, creating the row if it isn't there yet
function addUnits(tx, item) {
  return tx.run(`INSERT INTO Inventory (SKU, Category, ItemName, Count, Location, Price, SupplierName) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (SKU, Location) DO UPDATE SET Count = Count + excluded.Count, LastModified = CURRENT_TIMESTAMP`,
    [item.SKU, item.Category, item.ItemName, item.Count, item.Location, item.Price, item.SupplierName]);
}

// The row for a SKU. ?location= is needed when the item is in both places.
async function findStock(tx, req) {
  const rows = await tx.all('SELECT * FROM Inventory WHERE SKU = ?', [req.params.sku]);
  const matches = req.query.location ? rows.filter(row => row.Location === req.query.location) : rows;
  check(matches.length > 0, 'Inventory not found', 404);
  check(matches.length === 1, 'This item is in the store and the warehouse. Say which one to change');
  return matches[0];
}

router.get('/inventory', requireAuth, handle(async req => {
  const { location } = req.query;
  return {
    data: await db.all(`SELECT * FROM Inventory ${location ? 'WHERE Location = ?' : ''} ORDER BY Category, ItemName`, location ? [location] : []),
  };
}));

// Record a purchase and add it to stock
router.post('/purchase-stock', requireAdmin, handle(async req => {
  const item = { AmountPaid: 0, Price: 0, ...req.body };
  const missing = ['SKU', 'Category', 'ItemName', 'Count', 'Location', 'SupplierName', 'Cost'].filter(name => item[name] == null || item[name] === '');
  check(!missing.length, `Missing: ${missing.join(', ')}`);
  check(isLocation(item.Location), LOCATION_MESSAGE);
  check(isCount(item.Count), 'Units must be a whole number above zero');
  check([item.Cost, item.AmountPaid, item.Price].every(isAmount), 'Amounts must be zero or more');
  check(item.AmountPaid <= item.Cost, 'Amount paid is more than the total cost');

  await db.transaction(async tx => {
    await tx.run('INSERT INTO PurchaseStock (SKU, Category, ItemName, Count, Location, SupplierName, Cost, AmountPaid) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [item.SKU, item.Category, item.ItemName, item.Count, item.Location, item.SupplierName, item.Cost, item.AmountPaid]);
    await addUnits(tx, item);
    await tx.run('UPDATE Finances SET Cost = Cost + ?, PaymentPending = PaymentPending + ? WHERE Id = 1', [item.Cost, cents(item.Cost - item.AmountPaid)]);
    await db.log(tx, req.user, `Added stock: SKU ${item.SKU} Count ${item.Count} to ${item.Location}`);
  });
  return { message: 'Stock added' };
}, 201));

router.put('/inventory/:sku', requireAdmin, handle(async req => {
  const { body } = req;
  const names = FIELDS.filter(name => body[name] !== undefined);
  check(names.length, 'Nothing to change');
  check(body.Count === undefined || body.Count === 0 || isCount(body.Count), 'Units must be a whole number, zero or more');
  check(body.Price === undefined || isAmount(body.Price), 'Price must be zero or more');
  check(body.Location === undefined || isLocation(body.Location), LOCATION_MESSAGE);

  await db.transaction(async tx => {
    const row = await findStock(tx, req);
    if (body.Location && body.Location !== row.Location) {
      const taken = await tx.get('SELECT SKU FROM Inventory WHERE SKU = ? AND Location = ?', [row.SKU, body.Location]);
      check(!taken, `This item already has stock in the ${body.Location.toLowerCase()}`);
    }
    await tx.run(`UPDATE Inventory SET ${names.map(name => `${name} = ?`).join(', ')}, LastModified = CURRENT_TIMESTAMP WHERE SKU = ? AND Location = ?`,
      [...names.map(name => body[name]), row.SKU, row.Location]);
    await db.log(tx, req.user, `Updated inventory SKU ${row.SKU} in ${row.Location}`);
  });
  return { message: 'Inventory updated' };
}));

// Move units from the warehouse to the store
router.post('/inventory/:sku/move', requireAdmin, handle(async req => {
  const { sku } = req.params;
  const { quantity } = req.body;
  check(isCount(quantity), 'Units must be a whole number above zero');

  await db.transaction(async tx => {
    const from = await tx.get("SELECT * FROM Inventory WHERE SKU = ? AND Location = 'Warehouse'", [sku]);
    check(from, 'This item is not in the warehouse', 404);
    check(from.Count >= quantity, `Only ${from.Count} in the warehouse`);
    await addUnits(tx, { ...from, Location: 'Store', Count: quantity });
    if (from.Count === quantity) await tx.run("DELETE FROM Inventory WHERE SKU = ? AND Location = 'Warehouse'", [sku]);
    else await tx.run("UPDATE Inventory SET Count = Count - ?, LastModified = CURRENT_TIMESTAMP WHERE SKU = ? AND Location = 'Warehouse'", [quantity, sku]);
    await db.log(tx, req.user, `Moved ${quantity} of SKU ${sku} from Warehouse to Store`);
  });
  return { message: 'Stock moved' };
}));

router.delete('/inventory/:sku', requireAdmin, handle(async req => {
  await db.transaction(async tx => {
    const row = await findStock(tx, req);
    await tx.run('DELETE FROM Inventory WHERE SKU = ? AND Location = ?', [row.SKU, row.Location]);
    await db.log(tx, req.user, `Deleted inventory SKU ${row.SKU} from ${row.Location}`);
  });
  return { message: 'Inventory deleted' };
}));

module.exports = router;
