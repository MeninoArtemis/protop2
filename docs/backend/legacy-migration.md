# Legacy Data Migration Guide (`banco-fabrica.json` → Backend v2)

## 1. Overview

Any JSON backup exported from the original static prototype (`banco-fabrica.json` or `localStorage` dump) can be imported directly into the NestJS + PostgreSQL backend using `POST /api/v1/backups/import-json`.

The importer (`legacy-import.mapper.ts`) automatically detects and normalizes both:
- **Legacy v1** prototype backups (short IDs like `"m1"`, abbreviated keys like `cat`, `mid`, `qty`, `val`, `paid`, `due`, and Portuguese enum values like `"reaproveitavel"` / `"investimento"`).
- **Modern v2** backend exports (UUIDs and English camelCase fields).

### Safety Guarantees
- **Transactional replacement:** All 9 operational tables (`materials`, `material_entries`, `material_consumptions`, `material_losses`, `products`, `productions`, `sales`, `expenses`, `partner_credits`) are replaced atomically inside a single `prisma.$transaction`. If any validation fails, nothing is modified.
- **Users and sessions are never touched:** `users` and `user_sessions` are preserved untouched — your active login token remains valid after import or reset.
- **Stock integrity check:** Before writing to PostgreSQL, the importer verifies that `entries - consumptions - losses >= 0` for every material. If any material would go negative, the import aborts with `422 NEGATIVE_STOCK_NOT_ALLOWED`.

---

## 2. Step-by-Step Migration

### Step 1: Export JSON from the Static Prototype
In the static prototype, click **Exportar JSON** (or locate your existing `banco-fabrica.json` file).

### Step 2: Authenticate Against the Backend
```bash
TOKEN=$(curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@factory.local","password":"ChangeMe123!"}' | jq -r '.accessToken')
```

### Step 3: Import the Legacy JSON File
```bash
curl -X POST http://localhost:3001/api/v1/backups/import-json \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @banco-fabrica.json
```

Expected response (`200 OK`):
```json
{
  "imported": true,
  "counts": {
    "materials": 12,
    "entries": 45,
    "consumptions": 80,
    "losses": 15,
    "products": 8,
    "productions": 60,
    "sales": 52,
    "expenses": 30,
    "partnerCredits": 4
  }
}
```

### Step 4: Verify Migrated Totals
Call `GET /api/v1/dashboard/summary` and `GET /api/v1/payables` to confirm revenue, factory spend, inventory value, and open payables match the prototype's figures.

---

## 3. Legacy v1 → Backend v2 Field Mapping

| Collection | Legacy v1 Field | Backend v2 Field | Normalization Rule |
| :--- | :--- | :--- | :--- |
| `materials` | `id` (e.g. `"m1"`) | `id` (UUID) | Non-UUID IDs receive a generated UUID mapped consistently across all references |
| `materials` | `cat`, `min` | `category`, `minStock` | `minStock` clamped to `>= 0` |
| `entries` | `mid`, `qty`, `unit`, `extra`, `paid`, `due` | `materialId`, `quantity`, `unitCost`, `extraCost`, `isPaid`, `dueDate` | `dueDate` forced to `null` when `isPaid === true` |
| `consumptions` | `mid`, `qty`, `cost` | `materialId`, `quantity`, `totalCost` | `area` defaults to `"Production"` |
| `losses` | `mid`, `qty`, `cost`, `kind` | `materialId`, `quantity`, `totalCost`, `kind` | `"reaproveitavel"` → `RECYCLABLE`; `"definitiva"` → `DEFINITIVE` |
| `products` | `goal` | `defaultGoal` | Deduplicated case-insensitively by `name` |
| `productions` | `product`, `qty`, `note` | `productName`, `quantity`, `notes` | Automatically links `productId` by matching `productName` |
| `sales` | `product`, `qty`, `paid`, `due`, `note` | `productName`, `quantity`, `isPaid`, `dueDate`, `notes` | Auto-links `productId`; `dueDate` forced to `null` when `isPaid === true` |
| `expenses` | `kind`, `cat`, `desc`, `val`, `paid`, `due` | `kind`, `category`, `description`, `amount`, `isPaid`, `dueDate` | `"investimento"` → `INVESTMENT`; others → `OPERATIONAL`; `dueDate` forced to `null` when paid |
| `partnerCredits` | `partner`, `desc`, `val` | `partnerName`, `description`, `amount` | `partnerName` defaults to `"Partner"` |
