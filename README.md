# Nexacore Inventory

Inventory management for one company: items and stock, sales, purchases, customers, vendors, reports, orders from a POS or website, and low stock emails.

- **Backend:** Java 17, Spring Boot 3.5, PostgreSQL 16, Flyway ([src](src))
- **Frontend:** Next.js 16, React 19, Tailwind CSS ([frontend](frontend))

## Run it with Docker

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. Copy `.env.example` to `.env` and set at least `NEXACORE_DB_PASSWORD` and `NEXACORE_JWT_SECRET`.
2. In the project folder, run:

   ```bash
   docker compose up --build -d --wait
   ```

3. Open http://localhost:3000 and register. The first user becomes the admin. After that, registration is closed and the admin adds the other users under **Settings > Users**.

`docker compose down` stops everything and keeps the data. **`docker compose down -v` also deletes the data.**

If a port is already in use, set `NEXACORE_WEB_PORT`, `NEXACORE_API_PORT` or `NEXACORE_DB_PORT` in `.env` and run the command from step 2 again.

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

You need Java 17, Node.js 24 and a PostgreSQL database. This starts only the database from Docker, on port 5433:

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

## Settings in `.env`

| Name | Purpose |
|---|---|
| `NEXACORE_DB_PASSWORD` | Database password. Docker sets it when it first creates the database. |
| `NEXACORE_JWT_SECRET` | Signs logins. At least 32 characters. If it changes, everyone has to log in again. |
| `NEXACORE_WEBHOOK_SECRET` | Shared with the POS or website. At least 32 characters. Without it, orders are refused. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | Low stock emails. Without `SMTP_HOST` they are off. Gmail needs an [app password](https://myaccount.google.com/apppasswords). |
| `NEXACORE_WEB_PORT`, `NEXACORE_API_PORT`, `NEXACORE_DB_PORT` | Ports for Docker. |

Never commit `.env`.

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

## More

- API documentation of the running backend: http://localhost:8080/swagger-ui.html
- Database changes are in [src/main/resources/db/migration](src/main/resources/db/migration). Add a new file for each change and never edit an old one.
