# Kristallball — Military Asset Management System

Enterprise-style full-stack app for tracking vehicles, weapons, and ammunition across multiple bases, with role-based access, atomic transfers, and full audit logging.

## Features
- JWT authentication (Bcrypt-hashed passwords)
- RBAC: `ADMIN`, `BASE_COMMANDER`, `LOGISTICS_OFFICER`
- Backend-enforced base-level data isolation (Base Commanders cannot access other bases regardless of query params)
- Purchases, Transfers (atomic DB transaction + rollback), Assignments, Expenditures
- Dynamic dashboard: Opening Balance, Net Movement (Purchases + Transfers In − Transfers Out), Assigned, Expended, Closing Balance — all computed live via SQL aggregation, never stored
- Net Movement breakdown modal
- Centralized audit logging for every mutating action
- Charts (inventory by base / by equipment)

## Tech Stack
**Frontend:** React, Vite, Tailwind CSS, Lucide React, Recharts, Axios, React Router
**Backend:** Node.js, Express, Prisma ORM
**Database:** PostgreSQL
**Auth:** JWT + Bcrypt

## Architecture
```
React (Vite) → Axios → Express REST API → Prisma → PostgreSQL
```

## Project Structure
```
military-asset-management/
├── backend/        Express API, Prisma schema, controllers, RBAC middleware
├── frontend/        React app
├── schema.sql       Raw PostgreSQL DDL (matches prisma/schema.prisma)
└── README.md
```

## Setup

### 1. Database
Create a PostgreSQL database (locally, or via Supabase/Neon/Render). Note the connection string.

### 2. Backend
```bash
cd backend
cp .env.example .env      # fill in DATABASE_URL and JWT_SECRET
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed               # loads demo bases, equipment, users, sample transactions
npm run dev                 # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env       # VITE_API_BASE_URL=http://localhost:5000/api
npm install
npm run dev                 # http://localhost:5173
```

## Environment Variables
**backend/.env**
| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random secret for signing JWTs |
| `PORT` | API port (default 5000) |
| `CORS_ORIGIN` | Allowed frontend origin |

**frontend/.env**
| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API |

## Sample Credentials
| Role | Username | Password | Scope |
|---|---|---|---|
| Admin | `admin_user` | `AdminPass123!` | All bases |
| Base Commander | `commander_alpha` | `CommandPass123!` | Fort Alpha only |
| Logistics Officer | `logistics_officer` | `LogisticsPass123!` | Purchases & Transfers |

> Change these before any real deployment.

## Core Formulas
```
Net Movement    = Purchases + Transfers In − Transfers Out
Closing Balance = Opening Balance + Net Movement − Assigned − Expended
```
Opening balance is the closing balance of everything strictly before the selected date range — no value is ever hardcoded or stored redundantly (see `backend/services/inventoryService.js`).

## API Reference
All endpoints except `/api/auth/login` require `Authorization: Bearer <token>`.

| Method | Endpoint | Roles | Notes |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Returns JWT + user |
| GET | `/api/assets` | All | Closing balances per base/equipment |
| GET | `/api/assets/:id` | All | Detail for one equipment type |
| GET | `/api/assets/dashboard` | All | Filters: `baseId, equipmentTypeId, startDate, endDate` |
- **Live application:** [military-asset-management-frontent.onrender.com](https://military-asset-management-frontent.onrender.com)
| POST | `/api/purchases` | Admin, Logistics | Create purchase |
| GET | `/api/purchases` | All | Base-scoped for Commander |
| GET | `/api/purchases/:id` | All | |
| POST | `/api/transfers` | Admin, Logistics, Commander | Atomic; Commander source forced to own base |
| GET | `/api/transfers` | All | |
| GET | `/api/transfers/:id` | All | |
| POST | `/api/assignments` | Admin, Commander | |
| GET | `/api/assignments` | All | |
| POST | `/api/expenditures` | Admin, Commander | |
| GET | `/api/expenditures` | All | |
| GET | `/api/audit-logs` | Admin | Filters: `userId, action, startDate, endDate` |

Response codes: `200/201` success, `400` validation, `401` unauthenticated, `403` unauthorized/wrong-base, `404` not found, `409` insufficient inventory, `500` server error.

## Security
- Bcrypt password hashing, JWT auth, Helmet, CORS
- `authorizeRoles(...)` middleware for RBAC
- `enforceBaseScope` / `enforceTransferScope` force a Base Commander's own `baseId` server-side — client-supplied `baseId` is always overridden, never trusted
- All writes use Prisma parameterized queries (no raw string SQL injection surface) except the transfer re-check, which uses parameterized `$queryRawUnsafe` placeholders
- Transfers run inside `prisma.$transaction`, re-validating inventory and writing the audit log atomically; any failure rolls back the whole operation

## Testing
Import the API into Postman/Insomnia and verify:
- Login → 200 with token; wrong password → 401
- Base Commander hitting `?baseId=<other>` → still scoped to own base
- Logistics Officer hitting `/api/audit-logs` → 403
- Transfer with quantity 0, negative quantity, same source/destination, insufficient inventory → 400/409
- Successful transfer → balances update immediately on `/api/assets/dashboard`

## Deployment
- **Frontend:** Vercel/Netlify, set `VITE_API_BASE_URL` to the deployed backend URL
- **Backend:** Render/Railway, set `DATABASE_URL` and `JWT_SECRET`, run `npx prisma migrate deploy` on release
- **Database:** Supabase / Neon / Render PostgreSQL
- Set `CORS_ORIGIN` on the backend to the deployed frontend origin

## Production Checklist
See `documentation/production-checklist.md`.
