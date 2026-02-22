# Flowqet CHiPS Migration Instructions

After pulling the latest changes, run the following to apply the new schema:

## 1. Set DATABASE_URL

Ensure `.env` in the project root (or `server/`) has:

```
DATABASE_URL="postgresql://user:password@localhost:5432/flowqet"
```

## 2. Run Prisma Migration

```bash
cd server
npx prisma migrate dev --name add_flowqet_chips_features --schema=prisma/schema.prisma
```

Or if you prefer to generate SQL without applying:

```bash
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
```

## 3. Reseed Database (Optional)

To populate governance levels and sample data:

```bash
node seed.js
```

## New API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/phases/project/:projectId` | List phases for a project |
| `POST /api/phases/project/:projectId/init` | Initialize Waterfall/Hybrid phases |
| `PUT /api/phases/:id` | Update phase dates |
| `POST /api/phases/:phaseId/gate/submit` | Submit phase gate for approval |
| `PUT /api/phases/gate/:gateId` | Approve/Reject phase gate |
| `GET /api/approvals/inbox` | Unified approval inbox |
| `POST /api/approvals/budget-escalation` | Submit budget escalation |
| `PUT /api/approvals/budget-escalation/:id` | Approve/Reject budget escalation |
| `POST /api/approvals/vendor-deliverable` | Create vendor deliverable |
| `PUT /api/approvals/vendor-deliverable/:id/submit` | Submit for review |
| `PUT /api/approvals/vendor-deliverable/:id` | Accept/Reject deliverable |
| `GET/POST/PUT /api/incidents` | Incident management |
| `GET/POST/PUT /api/change-requests` | Change request management |
