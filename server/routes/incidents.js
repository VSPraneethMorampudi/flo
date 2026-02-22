import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();
router.use(authMiddleware);

const INCIDENT_STATUSES = ['Reported', 'Acknowledged', 'In Progress', 'Resolved', 'RCA Submitted', 'Closed'];

router.get('/', async (req, res) => {
  try {
    const { projectId, status } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    const incidents = await prisma.incident.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    res.json(incidents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description, projectId } = req.body;
    const inc = await prisma.incident.create({
      data: {
        title: title || 'Untitled',
        description: description || '',
        projectId: projectId || null,
        reportedById: req.user.id
      }
    });
    await createAuditLog({
      req,
      action: 'Incident Reported',
      details: `"${inc.title}"`,
      entityType: 'Incident',
      entityId: inc.id,
      module: 'Incident'
    });
    res.status(201).json(inc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (status && !INCIDENT_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${INCIDENT_STATUSES.join(', ')}` });
    }
    const prev = await prisma.incident.findUnique({ where: { id: req.params.id } });
    if (!prev) return res.status(404).json({ error: 'Incident not found' });
    const data = {};
    if (status) data.status = status;
    if (status === 'Resolved' || status === 'Closed') data.resolvedAt = new Date();
    const inc = await prisma.incident.update({
      where: { id: req.params.id },
      data
    });
    if (status) {
      await createAuditLog({
        req,
        action: 'Incident Status Updated',
        details: `${prev.status} → ${status}`,
        entityType: 'Incident',
        entityId: inc.id,
        oldValue: prev.status,
        newValue: status,
        module: 'Incident'
      });
    }
    res.json(inc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/sla-breach', async (req, res) => {
  try {
    const inc = await prisma.incident.update({
      where: { id: req.params.id },
      data: { slaBreach: true }
    });
    await createAuditLog({
      req,
      action: 'SLA Breach Flagged',
      details: `Incident "${inc.title}" marked as SLA breach`,
      entityType: 'Incident',
      entityId: inc.id,
      module: 'Incident'
    });
    res.json(inc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
