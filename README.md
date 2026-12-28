<div align="center">

<img src="client/public/favicon.svg" width="80" alt="">

<h1>Sales Dash</h1>

<p>A point of sale and back office for small shops.<br>Sell, track stock, reward regulars and see how the store is doing.</p>

<p><a href="#getting-started"><b>Get started</b></a> &nbsp;·&nbsp; <a href="#what-it-does">What it does</a> &nbsp;·&nbsp; <a href="#more-detail">More detail</a></p>

<img src="docs/carousel.svg" width="100%" alt="Slideshow of the sales dashboard, point of sale, checkout, inventory, finances and dark theme">

<sub>Full size: <a href="docs/screenshots/sales.webp">Sales</a> · <a href="docs/screenshots/all-sales.webp">All sales</a> · <a href="docs/screenshots/pos.webp">Point of sale</a> · <a href="docs/screenshots/checkout.webp">Checkout</a> · <a href="docs/screenshots/inventory.webp">Inventory</a> · <a href="docs/screenshots/finances.webp">Finances</a> · <a href="docs/screenshots/sales-dark.webp">Dark theme</a> · <a href="docs/screenshots/login.webp">Sign in</a></sub>

</div>

<br>

## What it does

<table>
<tr>
<td width="33%" valign="top"><h3>Point of sale</h3>Search, fill the cart and take cash, card, UPI or mobile wallet. The server checks every price, discount and stock count.</td>
<td width="33%" valign="top"><h3>Sales</h3>Revenue, categories and best sellers, compared with the period before. Search, sort, group and open any sale.</td>
<td width="33%" valign="top"><h3>Inventory</h3>Separate counts for the store and the warehouse, moves between them, and a warning below 10 units.</td>
</tr>
<tr>
<td valign="top"><h3>Finances</h3>Cash flow, stock costs, what you owe each supplier, and payments against each purchase.</td>
<td valign="top"><h3>Loyalty</h3>Customers earn 1 point per SAR 1 spent. 10 points take SAR 1 off at checkout.</td>
<td valign="top"><h3>Users and activity</h3>Sales staff only see the point of sale. Admins see everything, including a log of sign-ins, sales and changes.</td>
</tr>
</table>

<br>

<img src="docs/phone.svg" width="100%" alt="The sales dashboard and point of sale on two phones">

<br>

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

## More detail

<details>
<summary><b>Settings</b></summary>
<br>

Set these in `.env`:

| Variable | What it does |
|---|---|
| `JWT_SECRET` | Signs sessions. Required, 32 characters or more |
| `PORT` | API port. The client's dev server expects `5000`; the default is `3000` |
| `NODE_ENV` | `production` turns on strict CORS, HTTPS headers and request logs |
| `ALLOWED_ORIGINS` | Other sites allowed to call the API in production, separated by commas |
| `ADMIN_DEFAULT_PASSWORD` | Password for the first admin, used once when the database is created |

To rename the app, change `APP_NAME` in [`client/src/config.js`](client/src/config.js).

</details>

<details>
<summary><b>Running it for real</b></summary>
<br>

```bash
npm run build
npm start
```

The server also serves the built client, so there is only one process to run. Scripts for Ubuntu on AWS are in [`deployment/`](deployment/README.md), and [`DEPLOYMENT_CHECKLIST.md`](DEPLOYMENT_CHECKLIST.md) lists what to check before going live.

</details>

<details>
<summary><b>How the code is organised</b></summary>
<br>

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

</details>

<details>
<summary><b>Security and lost passwords</b></summary>
<br>

- Passwords are hashed with bcrypt, and sessions last 24 hours.
- Five wrong passwords lock that username and address for 15 minutes.
- Roles are checked on the server for every request.
- `.env` and database files are never committed.

Locked out? Set a new password for `admin`:

```bash
node server/set-admin-pass.js "a-new-password"
```

</details>

<br>

<div align="center"><sub>Built with React, Vite, Express and SQLite</sub></div>
