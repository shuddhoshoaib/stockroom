# Stockroom Inventory Management System

One project: the Spring Boot REST API **and** the HTML/CSS/JS frontend (in `src/main/resources/static/`).
The backend serves the pages itself, so there is one app, one URL, and login/CSRF work with no extra setup.

## Run it on your computer

Prerequisites: **JDK 17 or newer** and **Maven 3.9+**.

```
mvn spring-boot:run
```

Open **http://localhost:8080** and sign in (accounts below). No separate frontend server is needed.

## Put it online (Render, free)

1. **Push this folder to GitHub.** Create an empty repository on github.com, then in this folder run:
   ```
   git init
   git add .
   git commit -m "Stockroom inventory system"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
2. **Create the service on Render.** Sign in at https://render.com with GitHub, click **New > Web Service**,
   pick your repository, and set:
   - Language / Runtime: **Docker** (Render finds the `Dockerfile` automatically)
   - Instance type: **Free**
   - Leave everything else as it is, then click **Deploy Web Service**.
3. Wait for the build (about 5 to 10 minutes the first time) until the log shows `Started InventoryApplication`.
   Your site is at the `https://....onrender.com` link at the top of the page.

Things to know about the free plan:
- After 15 minutes with no visitors the app sleeps; the next visit takes about a minute to wake it. Open the link before you demo.
- The H2 database file is not kept when the app restarts, sleeps or redeploys. It starts again with the sample
  data and demo accounts, which is handy for a class demo. For permanent data, connect a hosted database instead.
- The demo passwords are public in this README. Change them on the Users page if the site stays online.
- Every `git push` to `main` redeploys automatically.

---

## Original backend notes

On the first start the app creates these accounts and some sample products:

| Role  | Email           | Password |
|-------|-----------------|----------|
| Admin | admin@ims.local | admin123 |
| Staff | staff@ims.local | staff123 |

Change these before any real use. To skip the sample data set `app.seed.enabled=false` in `application.properties`
(you then need to insert your first Admin yourself).

### Use MySQL instead

Create nothing by hand (the database is created automatically), then:

```
mvn spring-boot:run -Dspring-boot.run.profiles=mysql
```

Defaults: `localhost:3306`, database `stockroom`, user `root`, empty password. Override with the environment variables `DB_USER` and `DB_PASSWORD`, or edit `application-mysql.properties`.

### Run the tests

```
mvn test
```

## Frontend

The pages live in `src/main/resources/static/` (plain HTML, CSS, vanilla JS, no build step).
`js/config.js` has `MOCK: false`, so every page talks to this API on the same origin. Set `MOCK: true` only to run
the pages as a browser-only demo with no backend.

## Security model

- `POST /api/auth/login` creates a server session (cookie `JSESSIONID`). Wrong email, wrong password and inactive accounts all return the same 401 message.
- State-changing requests need the CSRF header. The server sets an `XSRF-TOKEN` cookie; the frontend's `js/api.js` already echoes it as `X-XSRF-TOKEN`.
- Roles are enforced in `config/SecurityConfig.java`: Admin only for `/api/users/**`, `/api/reports/movement-summary`, `/api/inventory/adjustment`, product delete, and category/supplier create/update/delete.
- The user recorded on a stock movement comes from the session, never from the request body.

## Endpoints

All errors are JSON: `{ "message": "...", "fields": { "sku": "SKU already in use" } }` with status 400, 401, 403, 404 or 409.

| Method | Path | Access | Notes |
|---|---|---|---|
| POST | /api/auth/login | public | `{email, password}` returns the user |
| POST | /api/auth/logout | any | 204 |
| GET | /api/auth/me | signed in | current user |
| GET | /api/dashboard | signed in | counts, `lowStock` (top 6), `recent` (last 7 movements) |
| GET | /api/products | signed in | filters: `q`, `categoryId`, `low=true`, `active=true/false` |
| GET | /api/products/{id} | signed in | |
| POST | /api/products | signed in | `quantity` becomes an "Opening stock" transaction |
| PUT | /api/products/{id} | signed in | ignores `quantity`; `active` only applied for Admin |
| DELETE | /api/products/{id} | Admin | deactivates if it has history, otherwise deletes |
| GET/POST/PUT/DELETE | /api/categories | read: signed in, write: Admin | DELETE deactivates, 409 if active products use it |
| GET/POST/PUT/DELETE | /api/suppliers | read: signed in, write: Admin | DELETE deactivates |
| POST | /api/inventory/stock-in | signed in | `{productId, quantity, note}` |
| POST | /api/inventory/stock-out | signed in | 409 if quantity exceeds stock |
| POST | /api/inventory/adjustment | Admin | `{productId, newQuantity, note}`; note required |
| GET | /api/transactions | signed in | filters: `productId`, `type`, `from`, `to` (YYYY-MM-DD), `q` |
| GET | /api/users | Admin | filters: `q`, `active` |
| POST | /api/users | Admin | password at least 8 characters |
| PUT | /api/users/{id} | Admin | blank password keeps the current one; you can't deactivate or demote yourself |
| GET | /api/reports/low-stock | signed in | quantity at or below minimum |
| GET | /api/reports/movement-summary | Admin | `from`, `to` |

Example stock-in response:
`{"transactionId":104,"productId":12,"type":"STOCK_IN","quantity":8,"previousQuantity":20,"newQuantity":28,"createdAt":"2026-12-03T16:00:00"}`

## Where the four OOP pillars are

| Pillar | Where |
|---|---|
| Encapsulation | `entity/Product`: `quantity` is private and only changes through `increaseStock()`, `decreaseStock()`, `adjustTo()`, which refuse invalid values. `InventoryTransaction` has getters and no setters. |
| Inheritance | `BaseEntity` (id) -> `Deactivatable` (active flag, `deactivate()`) -> `Product`, `Category`, `Supplier`, `UserAccount`. Also `AbstractStockOperation` -> `StockInOperation`, `StockOutOperation`, `AdjustmentOperation`. |
| Polymorphism | `service/operation/StockOperation`: `InventoryService` calls `operation.execute(...)` and the stock-in, stock-out or adjustment rules run depending on the object. `displayName()` is overridden by every `Deactivatable`. |
| Abstraction | `InventoryOperations` interface: `InventoryController` depends on it and never sees repositories or locking. `StockOperation` hides each rule's details. |

## Design notes

- Stock changes run inside one database transaction (`@Transactional` on `InventoryService`), with a pessimistic row lock on the product so two simultaneous stock-outs cannot both take the last units. If anything fails, the quantity and the transaction record roll back together.
- Money uses `BigDecimal`. Timestamps are `LocalDateTime`.
- List endpoints filter in Java after loading, which is fine at student/small-shop scale. For large data, move the filters into JPQL queries.
- `spring.jpa.hibernate.ddl-auto=update` creates and updates tables for you. For production use migrations (Flyway) instead.

## Layout

```
src/main/java/com/example/inventory/
  config/ controller/ dto/ entity/ enums/ exception/ repository/ service/ service/operation/
src/main/resources/ application.properties, application-mysql.properties, static/ (the frontend)
src/test/java/...   StockRulesTest (plain JUnit, no database)
```
