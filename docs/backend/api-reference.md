# API Reference — Factory Management MVP (`/api/v1`)

Base URL (local development): `http://localhost:3001/api/v1`  
Interactive Swagger UI: `http://localhost:3001/api/docs`  
OpenAPI 3.0 JSON Schema: `http://localhost:3001/api/docs-json`

> **Tip for Next.js TypeScript generation:** You can generate full TypeScript types directly from the running backend with:
> ```bash
> npx openapi-typescript http://localhost:3001/api/docs-json -o src/types/api.d.ts
> ```

---

## 1. Common Conventions

- **Dates:** All business dates use ISO `YYYY-MM-DD` strings (e.g., `"2026-12-01"`).
- **Period & Search Query Params:** List endpoints accept optional `from=YYYY-MM-DD`, `to=YYYY-MM-DD`, and `search=<text>` (case-insensitive substring match).
- **Validation:** Global `ValidationPipe` enforces `whitelist: true` and `forbidNonWhitelisted: true`. Unknown fields on DTO-backed endpoints return `400`.
- **Standard Error Envelope:**
  ```json
  {
    "statusCode": 422,
    "code": "INSUFFICIENT_MATERIAL_STOCK",
    "message": "Insufficient stock for material 'LDPE Resin' (available: 50 kg).",
    "timestamp": "2026-12-01T21:00:00.000Z",
    "path": "/api/v1/material-consumptions"
  }
  ```

### Business Error Codes

| HTTP | Code | Meaning |
| :--- | :--- | :--- |
| `400` | `INVALID_CONFIRMATION` | `POST /backups/reset` called without `confirm: "RESET_ALL_DATA"` |
| `400` | `INVALID_BACKUP_PAYLOAD` | Non-object payload sent to `POST /backups/import-json` |
| `400` | `INVALID_BACKUP_REFERENCE` | Entry/consumption/loss references a missing material ID in backup |
| `401` | `INVALID_CREDENTIALS` | Wrong email/password or inactive user on login |
| `401` | `SESSION_EXPIRED` | Token expired (> 1h), logged out, or revoked by user deactivation |
| `404` | `*_NOT_FOUND` | Requested entity UUID does not exist |
| `409` | `EMAIL_ALREADY_IN_USE` | Duplicate user email |
| `409` | `MATERIAL_HAS_MOVEMENTS` | Cannot delete a material that has entries, consumptions, or losses |
| `409` | `PRODUCT_ALREADY_EXISTS` | Case-insensitive duplicate product name |
| `422` | `INSUFFICIENT_MATERIAL_STOCK` | Consumption or loss quantity exceeds available material stock |
| `422` | `NEGATIVE_STOCK_NOT_ALLOWED` | Entry edit/delete or backup import would leave a material with stock < 0 |
| `422` | `DISCOUNT_EXCEEDS_GROSS_TOTAL` | Sale `discount` is greater than `quantity * unitPrice` |

---

## 2. Endpoint Catalog

### Health & Auth
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns `{ status: "ok", database: "up", timestamp }` |
| `POST` | `/auth/login` | Public | Authenticates user, returns `{ accessToken, expiresAt, user }` |
| `GET` | `/auth/me` | Bearer | Returns `{ user, expiresAt }` for the active 1h session |
| `POST` | `/auth/logout` | Bearer | Revokes current session immediately |

### Users
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/users` | List all team users |
| `POST` | `/users` | Create a team user (`{ name, email, password }`) |
| `PATCH` | `/users/:id` | Update user; deactivating or changing password revokes all active sessions |

### Raw Materials & Transactional Inventory
| Method | Endpoint | Query Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/materials` | `search` | List materials with computed `stock`, `averageCost`, `stockValue`, `isLowStock` |
| `POST` | `/materials` | — | Create raw material (`{ name, category?, unit?, minStock?, supplier? }`) |
| `PATCH` | `/materials/:id` | — | Update material metadata |
| `DELETE` | `/materials/:id` | — | Delete material (blocked with `409 MATERIAL_HAS_MOVEMENTS` if used) |
| `GET` | `/material-entries` | `from`, `to`, `search` | List raw material purchases |
| `POST` | `/material-entries` | — | Register purchase (`isPaid === true` forces `dueDate = null`) |
| `PATCH` | `/material-entries/:id` | — | Update purchase (guarded against negative stock) |
| `PATCH` | `/material-entries/:id/toggle-paid` | — | Toggle `isPaid` (clears `dueDate` when paid) |
| `DELETE` | `/material-entries/:id` | — | Delete purchase (guarded against negative stock) |
| `GET` | `/material-consumptions` | `from`, `to`, `search` | List material consumptions by production area |
| `POST` | `/material-consumptions` | — | Consume material; freezes `totalCost = round2(qty * averageCost)` |
| `PATCH` | `/material-consumptions/:id` | — | Update consumption (preserves `totalCost` if material & qty unchanged) |
| `DELETE` | `/material-consumptions/:id` | — | Delete consumption (returns quantity to stock) |
| `GET` | `/material-losses` | `from`, `to`, `search`, `kind` | List losses (`kind`: `RECYCLABLE` \| `DEFINITIVE`) |
| `POST` | `/material-losses` | — | Register loss; freezes `totalCost = round2(qty * averageCost)` |
| `PATCH` | `/material-losses/:id` | — | Update loss |
| `DELETE` | `/material-losses/:id` | — | Delete loss |

### Products, Production & Sales
| Method | Endpoint | Query Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/products` | `search` | List finished product catalog |
| `POST` | `/products` | — | Create product (`{ name, unit?, defaultGoal? }`) |
| `PATCH` | `/products/:id` | — | Update product; renaming cascades `productName` to linked productions & sales |
| `DELETE` | `/products/:id` | — | Delete product (preserves historical productions & sales with `productId = null`) |
| `GET` | `/productions` | `from`, `to`, `search`, `line` | List production batches with `goalAttainmentPct` |
| `GET` | `/productions/finished-stock` | — | Finished goods stock (`producedQty - soldQty`) with `AVAILABLE` \| `ZERO` \| `OVER_SOLD` |
| `GET` | `/productions/unit-costs` | `from`, `to` | Area unit cost (`materialCost / producedQuantity`) |
| `POST` | `/productions` | — | Register production batch (auto-links `productId` by name if omitted) |
| `PATCH` | `/productions/:id` | — | Update production batch |
| `DELETE` | `/productions/:id` | — | Delete production batch |
| `GET` | `/sales` | `from`, `to`, `search` | List sales with `grossAmount` and `totalAmount` |
| `POST` | `/sales` | — | Register sale (validates `discount <= quantity * unitPrice`) |
| `PATCH` | `/sales/:id` | — | Update sale |
| `PATCH` | `/sales/:id/toggle-paid` | — | Toggle sale `isPaid` (clears `dueDate` when paid) |
| `DELETE` | `/sales/:id` | — | Delete sale |

### Finance, Payables, Lookups, Dashboard & Backups
| Method | Endpoint | Query Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/expenses` | `from`, `to`, `search`, `kind` | List expenses (`kind`: `OPERATIONAL` \| `INVESTMENT`) |
| `POST` | `/expenses` | — | Create expense (`isPaid === true` forces `dueDate = null`) |
| `PATCH` | `/expenses/:id` | — | Update expense |
| `PATCH` | `/expenses/:id/toggle-paid` | — | Toggle `isPaid` (clears `dueDate` when paid) |
| `DELETE` | `/expenses/:id` | — | Delete expense |
| `GET` | `/partner-credits` | `from`, `to`, `search` | Returns `{ items, periodTotal, allTimeTotal }` |
| `POST` | `/partner-credits` | — | Register partner credit (`partnerName` defaults to `"Partner"`) |
| `PATCH` | `/partner-credits/:id` | — | Update partner credit |
| `DELETE` | `/partner-credits/:id` | — | Delete partner credit |
| `GET` | `/payables` | — | Unified unpaid `material_entries` + `expenses`, sorted by `dueDate ASC NULLS LAST` |
| `GET` | `/payables/cashflow` | `from`, `to` | Open payables and receivables with due status, totals, and projected net |
| `GET` | `/audit-logs` | `from`, `to`, `entity`, `limit` (1–200) | Recent changes with actor, entity, action, and redacted request fields |
| `GET` | `/lookups` | — | Returns `{ areas, customers, partners, expenseCategories, productionLines }` |
| `GET` | `/dashboard/summary` | `from`, `to` | Returns all financial/industrial KPIs, `lowStockAlerts`, and 7 top-6 `charts` |
| `GET` | `/backups/export-json` | — | Export full v2 English JSON snapshot |
| `POST` | `/backups/import-json` | — | Import v2 English JSON or legacy v1 `banco-fabrica.json` atomically (frontend limit: 25 MB) |
| `GET` | `/backups/export-csv` | — | Export UTF-8 BOM (`\ufeff`) semicolon-separated CSV |
| `POST` | `/backups/reset` | — | Clears only the 9 operational tables (`{ confirm: "RESET_ALL_DATA" }`) |

---

## 3. Key Response Examples

### `GET /api/v1/dashboard/summary?from=2026-11-01&to=2026-11-30`
```json
{
  "period": { "from": "2026-11-01", "to": "2026-11-30" },
  "revenue": 1200,
  "materialPurchasesSpend": 470,
  "materialConsumptionCost": 94,
  "materialLossCost": 23.5,
  "recyclableLossCost": 23.5,
  "definitiveLossCost": 0,
  "operationalExpenses": 200,
  "investments": 1200,
  "factorySpend": 317.5,
  "operationalResult": 882.5,
  "profitMarginPct": 73.54,
  "partnerCreditsPeriod": 5000,
  "netCashWithPartnerAndInvestments": 4682.5,
  "receivablesTotal": 0,
  "payablesTotal": 670,
  "inventoryCostValue": 352.5,
  "lowStockAlerts": [
    {
      "materialId": "550e8400-e29b-41d4-a716-446655440000",
      "name": "PEBD",
      "unit": "kg",
      "stock": 75,
      "minStock": 80,
      "deficit": 5
    }
  ],
  "charts": {
    "productionByLine": [{ "label": "Line 1", "value": 160 }],
    "productionByProduct": [{ "label": "Trash Bag 50L", "value": 160 }],
    "salesByProduct": [{ "label": "Trash Bag 50L", "value": 1200 }],
    "salesByCustomer": [{ "label": "Market X", "value": 1200 }],
    "lossesByReason": [{ "label": "Trimming scrap", "value": 23.5 }],
    "consumptionByArea": [{ "label": "Extrusion 01", "value": 94 }],
    "productionByArea": [{ "label": "Cutting", "value": 160 }]
  }
}
```

### `GET /api/v1/payables`
```json
{
  "items": [
    {
      "sourceType": "EXPENSE",
      "sourceId": "33333333-3333-4333-8333-333333333333",
      "date": "2026-11-30",
      "dueDate": "2026-12-05",
      "dueStatus": "ON_TIME",
      "description": "Energy: Monthly bill",
      "amount": 200
    }
  ],
  "totalPayable": 200
}
```
`dueStatus` is computed relative to today (`OVERDUE`, `DUE_TODAY`, `ON_TIME`, `NO_DUE_DATE`).
