# Mini ERP + CRM Operations Portal

A full-stack Mini ERP and CRM Operations Portal built for wholesale and distribution companies. This system empowers internal teams (**Admin**, **Sales**, **Warehouse**, **Accounts**) to streamline Customer Management, Product Catalog & Inventory Tracking, Stock Audit Logs, and Sales Challans with automated stock deduction.

---

## Key Features

### 1. Authentication & Role-Based Access Control (RBAC)
- JWT-based authentication with 24-hour token validity.
- 4 distinct role permissions:
  - **Admin**: Full access across all modules, inventory management, CRM, and challans.
  - **Sales**: Customer CRM management, follow-up notes, and creating/confirming Sales Challans.
  - **Warehouse**: Inventory tracking, stock intake/adjustment (IN/OUT), and stock audit movement logs.
  - **Accounts**: View customers, products, stock levels, and sales challans for invoicing.
- **1-Click Role Switcher**: Built-in login screen presets and header role switcher for instant local role testing.

### 2. Customer CRM Module
- Manage Wholesale, Retail, and Distributor customer accounts.
- Fields: Customer Name, Mobile, Email, Business Name, GST Number (optional), Address, Status (`LEAD`, `ACTIVE`, `INACTIVE`), Follow-up Date, Notes.
- Customer search by name, email, mobile, or business name.
- Filter by Status and Customer Type.
- Customer Detail view with interactive **Follow-up Log Timeline**.

### 3. Product & Inventory Module
- Product fields: Name, SKU code, Category, Unit Price, Current Stock, Min Stock Alert limit, Warehouse Location.
- Low-stock warning badges with pulse animation for items below minimum threshold.
- **Stock Movement Log**: Tracks every stock intake, dispatch, and manual adjustment (`IN`/`OUT`) with change quantity, reason, staff user, and timestamp.
- Atomic stock adjustment modal for Warehouse staff.

### 4. Sales Challan & Automated Inventory Deduction
- Create Sales Challans in **DRAFT** or **CONFIRMED** status.
- Select customer and add multiple line items with live stock check.
- **Business Logic Enforcement**:
  - Automatically generates sequential challan numbers (`SCH-YYYY-XXXX`).
  - Upon confirmation, stock is deducted atomically in a database transaction.
  - Rejects confirmation with HTTP 400 if stock is insufficient for any line item.
  - Stock can **never** go negative.
  - Stores product snapshot data (name, SKU, unit price, quantity, line total) at the time of order placement.
- **PDF Export / Print Invoice**: One-click printable PDF invoice generator.

---

## Tech Stack

- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM, SQLite / PostgreSQL, JWT, bcryptjs.
- **Frontend**: React 18, Vite, TypeScript, Lucide Icons, Modern CSS (Glassmorphic ERP Dark Theme).
- **DevOps**: Docker, Docker Compose, Postman Collection JSON.

---

## Test Credentials (All 4 Roles)

All accounts share the default password: **`password123`**

| Role | Email | Privileges / Focus |
| :--- | :--- | :--- |
| **Admin** | `admin@erp.com` | Full administrative access across all modules |
| **Sales** | `sales@erp.com` | Customer CRM, Follow-up notes, Creating & Confirming Challans |
| **Warehouse** | `warehouse@erp.com` | Inventory management, Stock IN/OUT adjustments, Stock Audit Logs |
| **Accounts** | `accounts@erp.com` | View financial totals, customer invoices, and sales challans |

---

## Quick Start Guide (Local Setup)

### Prerequisites
- Node.js (v18 or v20 recommended)
- npm (v9+)

### Step 1: Install Dependencies
```bash
# Install Server Dependencies
cd server
npm install

# Install Client Dependencies
cd ../client
npm install
```

### Step 2: Initialize Database & Seed Demo Data
```bash
cd server
npx prisma db push
npm run db:seed
```

### Step 3: Run Development Servers
```bash
# Terminal 1: Backend Server (runs on http://localhost:5000)
cd server
npm run dev

# Terminal 2: Frontend App (runs on http://localhost:3000)
cd client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Use any of the 1-click test login buttons.

---

## Docker Setup (Bonus)

Run backend and frontend in Docker containers with zero setup:

```bash
docker-compose up --build
```
- Frontend app will be accessible at: `http://localhost:3000`
- Backend API will be accessible at: `http://localhost:5000`

---

## Postman API Collection

The repository includes a ready-to-import Postman collection: **`postman_collection.json`**.

### Included Endpoints:
- `POST /api/auth/login` (Login with JWT token generation)
- `GET /api/auth/me` (Current authenticated user profile)
- `GET /api/customers` (List, search, filter, paginate customers)
- `POST /api/customers` (Create customer)
- `POST /api/customers/:id/notes` (Add follow-up timeline note)
- `GET /api/products` (List products, low-stock filter)
- `POST /api/products` (Create product)
- `POST /api/products/:id/stock` (Manual stock movement IN/OUT)
- `GET /api/products/stock-logs/all` (Stock audit logs)
- `POST /api/challans` (Create Draft or Confirmed Sales Challan)
- `PUT /api/challans/:id/status` (Update status to CONFIRMED or CANCELLED)

---

## Deployment Instructions (Free Tier Hosting)

### 1. Database (Neon / Supabase / Render Postgres)
1. Create a free PostgreSQL database on [Neon.tech](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy your connection URI (`postgresql://user:password@ep-xyz.neon.tech/neondb?sslmode=require`).
3. Update `DATABASE_URL` in `server/.env` or deployment settings:
   ```env
   DATABASE_URL="postgresql://user:password@host/neondb"
   ```
4. Run `npx prisma db push` and `npm run db:seed`.

### 2. Backend (Render / Railway / Fly.io)
1. Connect your GitHub repository to [Render.com](https://render.com).
2. Create a **Web Service**, select `server` directory.
3. Build Command: `npm install && npm run build`
4. Start Command: `npx prisma db push && npm run db:seed && npm start`
5. Environment Variables:
   - `PORT`: `5000`
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `JWT_SECRET`: `your-production-secret-key`

### 3. Frontend (Vercel / Netlify / Render Static)
1. Connect your GitHub repository to [Vercel](https://vercel.com).
2. Set Root Directory to `client`.
3. Framework Preset: **Vite**.
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Set environment variable `VITE_API_URL` pointing to your deployed backend URL.

---

## Architecture & Design Overview

```
                                 ┌─────────────────────────────────┐
                                 │       React + Vite Frontend     │
                                 │ (TypeScript, Lucide Icons, CSS) │
                                 └────────────────┬────────────────┘
                                                  │ REST APIs / JWT Bearer
                                                  ▼
                                 ┌─────────────────────────────────┐
                                 │     Node.js + Express Server    │
                                 │     (TypeScript Controllers)    │
                                 └────────────────┬────────────────┘
                                                  │ Prisma ORM
                                                  ▼
                                 ┌─────────────────────────────────┐
                                 │  SQLite (Dev) / PostgreSQL (Prod)│
                                 └─────────────────────────────────┘
```

- **Data Integrity**: Challan confirmation and stock deduction are executed inside **atomic database transactions** (`prisma.$transaction`) to prevent race conditions or negative inventory.
- **Snapshot Storage**: Sales Challans save full JSON snapshots of customer and product states to maintain historical accuracy even if product prices change later.

---

## Known Limitations & Future Enhancements
- **Multi-Warehouse Transfer**: Current version tracks stock locations by string labels; future enhancement can introduce full inter-warehouse transfer workflows.
- **S3 Image Upload**: Product images are represented cleanly via category icons; S3 bucket integration can be added using the ready file input hooks.
