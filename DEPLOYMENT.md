# Flowqet Deployment Guide

## Quick Start (Local / Server)

### 1. Install Dependencies

```bash
# Root (frontend)
npm install

# Server (backend + database)
cd server && npm install
```

### 2. Setup Database (PostgreSQL)

1. **Create PostgreSQL database:**
   ```sql
   CREATE DATABASE flowqet_db;
   ```

2. **Configure root `.env`** (copy from `.env.example`):
   ```env
   DATABASE_URL="postgresql://postgres:your_password@127.0.0.1:5432/flowqet_db"
   JWT_SECRET="your-super-secret-jwt-key-change-in-production"
   PORT=4000
   ```

3. **Push schema and seed:**
   ```bash
   cd server
   npm run db:push   # Create PostgreSQL tables
   npm run db:seed   # Seed demo data
   ```

### 3. Run Development (two terminals)

**Terminal 1 – Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 – Frontend:**
```bash
npm run dev
```

Open http://localhost:3000 and log in with:
- **Super Admin:** sandeep.tikaria@chips.gov.in / password123
- **Manager:** harish.sinha@chips.gov.in / password123
- **Employee:** praneeth.m@ramtech.com / password123

---

## Production Deployment

### Option A: Single Server (Node serves everything)

1. **Build frontend:**
   ```bash
   npm run build
   ```

2. **Configure root `.env`:**
   ```env
   DATABASE_URL="postgresql://user:password@host:5432/flowqet_db"
   JWT_SECRET="your-strong-random-secret"
   PORT=4000
   NODE_ENV=production
   ```

3. **Setup and run server:**
   ```bash
   cd server
   npm run db:push
   npm run db:seed
   npm start
   ```

4. The server serves the built frontend from `dist/` and the API at `/api`.

5. Use a process manager (PM2, systemd) to keep it running:
   ```bash
   pm2 start server/index.js --name flowqet
   ```

### Option B: Separate Frontend Hosting (Vercel, Netlify, etc.)

1. Build frontend with API URL:
   ```bash
   VITE_API_URL=https://your-api-server.com/api npm run build
   ```

2. Deploy `dist/` to your static host.

3. Deploy the `server/` folder to Railway, Render, or a VPS.

4. Set CORS on the server to allow your frontend origin.

---

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/flowqet_db` |
| `JWT_SECRET` | Secret for JWT tokens | (required in production) |
| `PORT` | Server port | 4000 |
| `NODE_ENV` | `development` or `production` | development |
| `VITE_API_URL` | Frontend API base URL (production) | `/api` (same origin) |

---

## Database

- **PostgreSQL** is the database. All config is in the root `.env` file.
- Schema: `server/prisma/schema.prisma`
- Prisma CLI commands load env from root automatically via `run-with-root-env.js`.

---

## Resetting the Database

```bash
cd server
npm run db:reset
```

This resets the PostgreSQL schema and re-seeds demo data.
