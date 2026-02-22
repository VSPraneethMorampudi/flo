import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();
router.use(authMiddleware);

const CR_STATUSES = ['Submitted', 'Impact Analysis', 'Approved', 'Rejected', 'Planned', 'Implemented', 'Closed'];

router.get('/', async (req, res) => {
  try {
    const { projectId, status } = req.query;
    const where = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    const crs = await prisma.changeRequest.findMany({
      where,
      orderBy: { submittedAt: 'desc' }
    });
    res.json(crs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description, projectId, budgetImpact, timelineImpact } = req.body;
    const cr = await prisma.changeRequest.create({
      data: {
        title: title || 'Untitled',
        description: description || '',
        projectId: projectId || null,
        budgetImpact: budgetImpact || null,
        timelineImpact: timelineImpact || null,
        submittedById: req.user.id
      }
    });
    await createAuditLog({
      req,
      action: 'Change Request Submitted',
      details: `"${cr.title}"`,
      entityType: 'ChangeRequest',
      entityId: cr.id,
      module: 'ChangeRequest'
    });
    res.status(201).json(cr);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (status && !CR_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${CR_STATUSES.join(', ')}` });
    }
    const prev = await prisma.changeRequest.findUnique({ where: { id: req.params.id } });
    if (!prev) return res.status(404).json({ error: 'Change request not found' });
    const data = {};
    if (status) {
      data.status = status;
      if (['Approved', 'Rejected'].includes(status)) {
        data.approvedById = req.user.id;
        data.approvedAt = new Date();
      }
    }
    const cr = await prisma.changeRequest.update({
      where: { id: req.params.id },
      data
    });
    if (status) {
      await createAuditLog({
        req,
        action: 'Change Request Status Updated',
        details: `${prev.status} → ${status}`,
        entityType: 'ChangeRequest',
        entityId: cr.id,
        oldValue: prev.status,
        newValue: status,
        module: 'ChangeRequest'
      });
    }
    res.json(cr);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
