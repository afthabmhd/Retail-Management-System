<div align="center">

<img src="client/public/favicon.svg" width="72" alt="">

# Sales Dash

A point of sale and back office for small shops: sell, track stock, reward regulars and see how the store is doing.

![React](https://img.shields.io/badge/React_18-00473e?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_5-00473e?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express_4-00473e?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-00473e?logo=sqlite&logoColor=white)

![Sales dashboard with revenue, sales, loyalty and best sellers](docs/screenshots/sales.webp)

</div>

## Screenshots

| Point of sale | Checkout with loyalty points |
|---|---|
| ![Product grid and cart](docs/screenshots/pos.webp) | ![Checkout dialog](docs/screenshots/checkout.webp) |

| Inventory | Finances |
|---|---|
| ![Stock by location](docs/screenshots/inventory.webp) | ![Cash flow, suppliers and revenue](docs/screenshots/finances.webp) |

| Every sale | Dark theme |
|---|---|
| ![Searchable list of sales](docs/screenshots/all-sales.webp) | ![The sales dashboard in the dark theme](docs/screenshots/sales-dark.webp) |

| Sign in | On a phone |
|---|---|
| ![Sign-in page](docs/screenshots/login.webp) | <img src="docs/screenshots/sales-mobile.webp" width="190" alt="Dashboard on a phone"> <img src="docs/screenshots/pos-mobile.webp" width="190" alt="Point of sale on a phone"> |

## Features

- **Point of sale.** Search or filter products, build a cart, take cash, card, UPI or mobile wallet. Prices, discounts and stock are checked on the server.
- **Sales.** Revenue, categories and best sellers for 7 days, 30 days or all time, compared with the period before. Every sale can be searched, sorted, grouped and opened.
- **Inventory.** Stock is counted separately for the store and the warehouse, with moves between them and a warning below 10 units.
- **Finances.** Cash flow, stock costs, what is owed to each supplier, and payments against each purchase.
- **Loyalty.** Customers earn 1 point per SAR 1 spent. 10 points are worth SAR 1 at checkout.
- **Users and activity.** Admins see everything; Sales users only get the point of sale. Sign-ins, sales and changes are logged.
- **Design.** Light and dark themes, phone and desktop layouts, and motion that respects the reduced-motion setting.

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/afthabmhd/Retail-Management-System.git
cd Retail-Management-System
npm install
npm install --prefix client
```

Copy `server/.env.example` to `.env` in the main folder and set `JWT_SECRET` to at least 32 random characters. This prints one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then, optionally, add demo data (only works on an empty database):

```bash
npm run seed
```

Start the API and the client in two terminals:

```bash
npm start
```

```bash
npm --prefix client run dev
```

Open http://localhost:5173 and sign in as `admin` with `Admin@123`. **Change that password straight away**: click your initials in the top right corner.

## Configuration

Set these in `.env`:

| Variable | What it does |
|---|---|
| `JWT_SECRET` | Signs sessions. Required, 32 characters or more |
| `PORT` | API port. The client's dev server expects `5000`; the default is `3000` |
| `NODE_ENV` | `production` turns on strict CORS, HTTPS headers and request logs |
| `ALLOWED_ORIGINS` | Other sites allowed to call the API in production, separated by commas |
| `ADMIN_DEFAULT_PASSWORD` | Password for the first admin, used once when the database is created |

To rename the app, change `APP_NAME` in [`client/src/config.js`](client/src/config.js).

## Production

```bash
npm run build
npm start
```

The server also serves the built client, so there is only one process to run. Scripts for Ubuntu on AWS are in [`deployment/`](deployment/README.md), and [`DEPLOYMENT_CHECKLIST.md`](DEPLOYMENT_CHECKLIST.md) lists what to check before going live.

## How it's organised

```
server/
  server.js          Starts Express, serves the API and the built client
  routes/            account, inventory, sales, people, reports
  db.js              Schema, upgrades, queries and transactions
  auth.js            Passwords, tokens and role checks
  attempts.js        Locks sign-in after 5 wrong passwords
  seed-data.js       Demo data
client/src/
  config.js          The app's name
  Login, Sales, Admin   The three pages
  components/admin/  One view per dashboard tab
  components/shared/ Tables, dialogs, charts and other parts
  utils/             API calls, formatting, analytics and motion
```

Data is kept in one SQLite file, `server/database.db`, which is created on first start. Older databases are upgraded automatically; if stock has to be converted, a copy of the file is saved first.

## Security

- Passwords are hashed with bcrypt, and sessions last 24 hours.
- Five wrong passwords lock that username and address for 15 minutes.
- Roles are checked on the server for every request.
- `.env` and database files are never committed.

Locked out? Set a new password for `admin`:

```bash
node server/set-admin-pass.js "a-new-password"
```
