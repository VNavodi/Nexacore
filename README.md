# Nexacore Inventory

Inventory management for one company: items and stock, sales, purchases, customers, vendors, reports, orders from a POS or website, and low stock emails.

**Contents:** [Features](#features) · [Run it with Docker](#run-it-with-docker) · [Run it for development](#run-it-for-development) · [Settings](#settings-in-env) · [Roles](#who-can-do-what) · [POS orders](#orders-from-a-pos-or-website) · [Tests](#tests) · [Project structure](#project-structure) · [Troubleshooting](#troubleshooting)

- **Backend:** Java 17, Spring Boot 3.5, PostgreSQL 16, Flyway ([src](src))
- **Frontend:** Next.js 16, React 19, Tailwind CSS ([frontend](frontend))

## Features

| Page | What it does |
|---|---|
| Home | Overview of sales and stock |
| Inventory | Items, stock adjustments and the stock history of each item |
| Sales | Invoices: create, print and cancel |
| Purchases | Purchase orders: create, print and receive into stock |
| Customers, Vendors | Contact records used in sales and purchases |
| Reports | Sales and stock reports |
| Integrations | Orders from a POS or website, and the ones that need attention |
| Settings | Company details, tax rules, users and low stock emails (admin only) |

## Run it with Docker

This is the easiest way: it runs the database, backend and frontend together. You need [Git](https://git-scm.com/) and [Docker Desktop](https://www.docker.com/products/docker-desktop/), and Docker Desktop must be running.

1. Get the code:

   ```bash
   git clone https://github.com/VNavodi/Nexacore.git
   cd Nexacore
   ```

2. Create your settings file:

   ```bash
   # In Windows cmd, use "copy" instead of "cp"
   cp .env.example .env
   ```

3. Open `.env` and set:
   - `NEXACORE_DB_PASSWORD`: a password of your choice.
   - `NEXACORE_JWT_SECRET`: at least 32 random characters. `openssl rand -hex 32` makes one (on Windows, run it in Git Bash).
   - `SMTP_HOST`: leave it empty to turn emails off, or fill in all `SMTP_` values with your own mail account.

4. Start everything. The first time takes several minutes.

   ```bash
   docker compose up --build -d --wait
   ```

5. Open http://localhost:3000 and register. The first user becomes the admin. After that, registration is closed and the admin adds the other users under **Settings > Users**.

| Address | What |
|---|---|
| http://localhost:3000 | The app |
| http://localhost:8080/swagger-ui.html | API documentation |
| http://localhost:8080/actuator/health | Backend health check |
| `localhost:5433` | Database `inventorydb`, user `nexacore` |

### Everyday commands

| Command | What it does |
|---|---|
| `docker compose ps` | Shows what is running |
| `docker compose logs -f nexacore-api` | Follows the backend log (`Ctrl+C` to leave) |
| `docker compose up --build -d --wait` | Starts again, with the latest code |
| `docker compose down` | Stops everything and keeps the data |
| `docker compose down -v` | Stops everything and **deletes all data** |

If a port is already in use, set `NEXACORE_WEB_PORT`, `NEXACORE_API_PORT` or `NEXACORE_DB_PORT` in `.env` and run the command from step 4 again.

### Demo data

To show the app with 90 days of made-up sales, purchases and stock, register first and then run this in Git Bash or `cmd`. It refuses to run when the database already has data.

```bash
docker compose exec -T nexacore-db psql -U nexacore inventorydb < scripts/demo-data.sql
```

### Backup and restore

```bash
docker compose exec -T nexacore-db pg_dump -U nexacore --clean --if-exists inventorydb > backup.sql
```

To restore, stop the backend first. In Windows PowerShell 5, run these commands in `cmd` or Git Bash, because PowerShell changes the file's encoding.

```bash
docker compose stop nexacore-api
docker compose exec -T nexacore-db psql -U nexacore inventorydb < backup.sql
docker compose start nexacore-api
```

## Run it for development

You need Java 17, Node.js 24 and a PostgreSQL database. Maven is included. Create `.env` first, as in steps 1 to 3 above. If the whole app is running in Docker, stop it with `docker compose down`, because it uses the same ports.

This starts only the database from Docker, on port 5433:

```bash
docker compose up -d nexacore-db
```

Start the backend in the project folder. It reads `.env` and updates the database tables by itself.

```bash
# Git Bash, macOS or Linux
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/inventorydb ./mvnw spring-boot:run
```

```powershell
# PowerShell
$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://localhost:5433/inventorydb"; .\mvnw.cmd spring-boot:run
```

Without `SPRING_DATASOURCE_URL`, it uses the database `inventorydb` on port 5432 with the user `nexacore`.

Start the frontend in a second terminal, and open http://localhost:3000:

```bash
cd frontend
npm ci
npm run dev
```

Press `Ctrl+C` in each terminal to stop.

## Settings in `.env`

| Name | Purpose |
|---|---|
| `NEXACORE_DB_PASSWORD` | Database password. Docker sets it when it first creates the database. |
| `NEXACORE_JWT_SECRET` | Signs logins. At least 32 characters. If it changes, everyone has to log in again. |
| `NEXACORE_WEBHOOK_SECRET` | Shared with the POS or website. At least 32 characters. Without it, orders are refused. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | Low stock emails. Without `SMTP_HOST` they are off. Gmail needs an [app password](https://myaccount.google.com/apppasswords). |
| `NEXACORE_WEB_PORT`, `NEXACORE_API_PORT`, `NEXACORE_DB_PORT` | Ports for Docker. Defaults: 3000, 8080 and 5433. |

Never commit `.env`, and never put real passwords in `.env.example`.

These optional environment variables are for running without Docker:

| Name | Purpose |
|---|---|
| `SERVER_PORT` | Backend port. Default: 8080. |
| `NEXACORE_CORS_ORIGINS` | Web addresses that may call the backend. Default: any port on this computer. |
| `NEXT_PUBLIC_API_URL` | Backend address for the frontend. Default: `http://localhost:8080/api/v1`. |

## Who can do what

| Role | Rights |
|---|---|
| Admin | Everything, including users and settings |
| Manager | Items, stock, vendors, purchases, customers, sales, cancelling sales, POS orders |
| Staff | View records, make sales, add customers |

## Orders from a POS or website

Send each sale to `POST /api/v1/sales/webhook`. It becomes an invoice and reduces stock.

```json
{
  "orderId": "1001",
  "source": "POS",
  "items": [{ "sku": "SKU-001", "quantity": 2, "unitPrice": 150.00 }],
  "totalAmount": 300.00
}
```

- The header `X-Signature` must be the Base64 HMAC-SHA256 of the exact request body, made with `NEXACORE_WEBHOOK_SECRET`.
- Only `orderId` and the items' `sku` and `quantity` are required.
- After an error or no answer, send the order again. The same `source` and `orderId` never make a second invoice.
- Orders that cannot be sold, for example because stock is short, wait on the **Integrations** page.

To send a signed test order to your local server, run the command below. It makes a real invoice.

```bash
node scripts/send-test-order.mjs SKU-001 1
```

## Tests

| What | Command |
|---|---|
| Backend | `./mvnw verify` (Docker must be running: the tests start their own PostgreSQL) |
| Frontend | `cd frontend`, then `npm run lint`, `npx tsc --noEmit` and `npm run build` |
| Browser | See below |

The browser test runs on separate ports with its own empty database, so it does not touch your data:

```bash
docker compose -p nexacore-e2e --env-file frontend/e2e/e2e.env up --build -d --wait
cd frontend
npx playwright install chromium
npm run test:e2e
cd ..
docker compose -p nexacore-e2e --env-file frontend/e2e/e2e.env down -v
```

The last command deletes the test database. Run it before every new test, because the test needs an empty one.

GitHub Actions runs all of these on every pull request ([ci.yml](.github/workflows/ci.yml)).

## Project structure

```text
src/main/java/.../modules/        Backend, one folder per area (auth, inventory, sales, ...)
src/main/resources/db/migration/  Database changes (Flyway)
src/test/                         Backend tests
frontend/app/                     Pages
frontend/components/              Page contents and shared UI
frontend/lib/                     API calls and helpers
frontend/e2e/                     Browser test
scripts/                          Sends a test order
docker-compose.yml                Runs everything together
```

## Troubleshooting

| Problem | Solution |
|---|---|
| `Set NEXACORE_DB_PASSWORD in the .env file` | `.env` is missing or the value is empty. See step 3 above. |
| `port is already allocated` or `address already in use` | Another program uses the port. Change it in `.env`, or stop that program. |
| `password authentication failed` | The password in `.env` changed after the database was created. Put the old one back. If you do not need the data, run `docker compose down -v` and start again. |
| `database "inventorydb" does not exist` | The backend reached another PostgreSQL. Set `SPRING_DATASOURCE_URL` as shown above. |
| `NEXACORE_WEBHOOK_SECRET must have at least 32 characters` | Use a longer value, or leave it empty. |
| "Registration is closed" | An admin already exists. Ask them to add you under **Settings > Users**. |
| The backend does not start | Read `docker compose logs nexacore-api`. |

## More

- API documentation of the running backend: http://localhost:8080/swagger-ui.html
- Database changes are in [src/main/resources/db/migration](src/main/resources/db/migration). Add a new file for each change and never edit an old one.
