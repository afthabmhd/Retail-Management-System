// Fills an empty database with demo data: stock, customers, two months of sales and the
// purchases behind the stock. Usage: npm run seed
const db = require('./db');

// SKU, category, item, units, location, price, supplier
const STOCK = [
  ['SUIT-001', 'Suits', 'Classic Navy Suit', 15, 'Store', 299.99, 'Elite Tailors'],
  ['SUIT-002', 'Suits', 'Charcoal Grey Suit', 12, 'Store', 349.99, 'Elite Tailors'],
  ['SUIT-003', 'Suits', 'Black Tuxedo', 8, 'Store', 499.99, 'Premium Formal'],
  ['SHIRT-001', 'Shirts', 'White Dress Shirt', 45, 'Store', 49.99, 'Fabric Masters'],
  ['SHIRT-002', 'Shirts', 'Blue Oxford Shirt', 38, 'Store', 54.99, 'Fabric Masters'],
  ['SHIRT-003', 'Shirts', 'Black Dress Shirt', 30, 'Store', 52.99, 'Fabric Masters'],
  ['TIE-001', 'Accessories', 'Silk Tie - Navy', 60, 'Store', 29.99, 'Accessory World'],
  ['TIE-002', 'Accessories', 'Silk Tie - Burgundy', 55, 'Store', 29.99, 'Accessory World'],
  ['TIE-003', 'Accessories', 'Bow Tie - Black', 25, 'Store', 24.99, 'Accessory World'],
  ['PANT-001', 'Pants', 'Grey Dress Pants', 28, 'Store', 79.99, 'Elite Tailors'],
  ['PANT-002', 'Pants', 'Navy Dress Pants', 32, 'Store', 79.99, 'Elite Tailors'],
  ['PANT-003', 'Pants', 'Black Dress Pants', 35, 'Store', 79.99, 'Elite Tailors'],
  ['SHOE-001', 'Shoes', 'Black Oxford Shoes', 20, 'Store', 129.99, 'Footwear Plus'],
  ['SHOE-002', 'Shoes', 'Brown Derby Shoes', 18, 'Store', 139.99, 'Footwear Plus'],
  ['BELT-001', 'Accessories', 'Leather Belt - Black', 40, 'Store', 39.99, 'Accessory World'],
  ['BELT-002', 'Accessories', 'Leather Belt - Brown', 38, 'Store', 39.99, 'Accessory World'],
  ['BLAZER-001', 'Blazers', 'Navy Blazer', 14, 'Store', 199.99, 'Elite Tailors'],
  ['BLAZER-002', 'Blazers', 'Grey Sport Coat', 10, 'Store', 189.99, 'Elite Tailors'],
  ['VEST-001', 'Vests', 'Grey Waistcoat', 12, 'Store', 69.99, 'Elite Tailors'],
  ['VEST-002', 'Vests', 'Black Waistcoat', 15, 'Store', 69.99, 'Elite Tailors'],
  ['SUIT-004', 'Suits', 'Light Grey Suit', 25, 'Warehouse', 329.99, 'Elite Tailors'],
  ['SHIRT-004', 'Shirts', 'Pink Dress Shirt', 50, 'Warehouse', 49.99, 'Fabric Masters'],
  ['TIE-004', 'Accessories', 'Silk Tie - Red', 80, 'Warehouse', 29.99, 'Accessory World'],
];

// Name, phone, email, points
const CUSTOMERS = [
  ['John Smith', '555-0101', 'john.smith@email.com', 250],
  ['Michael Johnson', '555-0102', 'michael.j@email.com', 180],
  ['David Williams', '555-0103', 'david.w@email.com', 420],
  ['Robert Brown', '555-0104', 'robert.b@email.com', 95],
  ['James Davis', '555-0105', 'james.d@email.com', 310],
];

const DAYS = 60;
const PAYMENT_METHODS = ['Card', 'Cash', 'Card', 'UPI', 'Mobile Wallet'];
const cents = value => Math.round(value * 100) / 100;

// The same numbers every time, so everyone gets the same demo
let state = 7;
function random(max) {
  state = (state * 48271) % 2147483647;
  return state % max;
}

function timestamp(daysAgo) {
  const date = new Date(Date.now() - daysAgo * 86400000);
  date.setHours(9 + random(11), random(60), 0);
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function makeSales() {
  const inStore = STOCK.filter(item => item[4] === 'Store');
  const sales = [];
  for (let day = DAYS; day > 0; day -= 1) {
    const weekend = [5, 6].includes(new Date(Date.now() - day * 86400000).getDay());
    const count = random(3) + (weekend ? 3 : 1) + (day < 30 ? 1 : 0);
    for (let i = 0; i < count; i += 1) {
      const [sku, category, name, , , price] = inStore[random(inStore.length)];
      const quantity = price < 60 ? 1 + random(3) : 1;
      const customer = random(5) < 2 ? 1 + random(CUSTOMERS.length) : null;
      const amount = cents(price * quantity);
      const points = customer && random(4) === 0 ? 50 : 0;
      const discount = points / 10;
      sales.push(['Administrator', sku, category, name, quantity, amount, PAYMENT_METHODS[random(5)], customer, points || null, discount, cents(amount - discount), timestamp(day)]);
    }
  }
  return sales.sort((a, b) => a[11].localeCompare(b[11]));
}

// What the stock cost, with every third purchase only half paid
function makePurchases() {
  return STOCK.map(([sku, category, name, units, location, price, supplier], i) => {
    const cost = Math.round(units * price * 0.35);
    return [sku, category, name, units, location, supplier, cost, i % 3 ? cost : Math.round(cost / 2), timestamp(DAYS - i * 2)];
  });
}

async function insert(tx, table, columns, rows) {
  const sql = `INSERT INTO ${table} (${columns}) VALUES (${columns.split(',').map(() => '?').join(', ')})`;
  for (const row of rows) await tx.run(sql, row);
  console.log(`${table}: ${rows.length} rows`);
}

async function seed() {
  await db.init();
  const { used } = await db.get('SELECT (SELECT COUNT(*) FROM Inventory) + (SELECT COUNT(*) FROM Sales) + (SELECT COUNT(*) FROM PurchaseStock) AS used');
  if (used) {
    console.log('The database already has data, so nothing was added.');
    return;
  }
  await db.transaction(async tx => {
    await insert(tx, 'Inventory', 'SKU, Category, ItemName, Count, Location, Price, SupplierName', STOCK);
    await insert(tx, 'LoyaltyCustomers', 'Name, Phone, Email, LoyaltyPoints', CUSTOMERS);
    await insert(tx, 'Sales', 'SalesRepName, SKU, Category, ItemName, Quantity, Price, PaymentMethod, CustomerId, PointsApplied, Discount, FinalPrice, Timestamp', makeSales());
    await insert(tx, 'PurchaseStock', 'SKU, Category, ItemName, Count, Location, SupplierName, Cost, AmountPaid, Timestamp', makePurchases());
    await tx.run(`UPDATE Finances SET
      Revenue = (SELECT ROUND(SUM(FinalPrice), 2) FROM Sales),
      Cost = (SELECT SUM(Cost) FROM PurchaseStock),
      PaymentPending = (SELECT SUM(Pending) FROM PurchaseStock)`);
  });
}

seed().catch(e => {
  console.error('Seeding failed:', e.message);
  process.exitCode = 1;
});
