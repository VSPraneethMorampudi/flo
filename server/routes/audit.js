import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { entityType, department, userId, fromDate, toDate, limit = 100 } = req.query;
    const where = {};
    if (entityType) where.entityType = entityType;
    if (department) where.department = department;
    if (userId) where.userId = userId;
    if (fromDate || toDate) {
      where.timestamp = {};
      if (fromDate) where.timestamp.gte = String(fromDate);
      if (toDate) where.timestamp.lte = String(toDate);
    }
    const logs = await prisma.auditLog.findMany({
      where: Object.keys(where).length ? where : undefined,
      orderBy: { timestamp: 'desc' },
      take: Math.min(parseInt(limit, 10) || 100, 500)
    });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { action, details, entityType, entityId, oldValue, newValue, module } = req.body;
    const ip = req.ip || req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.connection?.remoteAddress || null;
    const log = await prisma.auditLog.create({
      data: {
        action: action || 'Action',
        userId: req.user.id,
        userName: req.user.name,
        details: details || '',
        timestamp: new Date().toISOString(),
        entityType: entityType || 'System',
        entityId: entityId || null,
        department: req.user.department || null,
        oldValue: oldValue ?? null,
        newValue: newValue ?? null,
        ipAddress: ip || null,
        module: module || entityType || null
      }
    });
    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/export', async (req, res) => {
  try {
    const { entityType, department, userId, fromDate, toDate, format = 'csv' } = req.query;
    const where = {};
    if (entityType) where.entityType = entityType;
    if (department) where.department = department;
    if (userId) where.userId = userId;
    if (fromDate || toDate) {
      where.timestamp = {};
      if (fromDate) where.timestamp.gte = String(fromDate);
      if (toDate) where.timestamp.lte = String(toDate);
    }
    const logs = await prisma.auditLog.findMany({
      where: Object.keys(where).length ? where : undefined,
      orderBy: { timestamp: 'desc' },
      take: 5000
    });
    if (format === 'csv') {
      const header = 'Timestamp,User,Action,Entity,Details,OldValue,NewValue,IP,Module\n';
      const rows = logs.map(l => `"${(l.timestamp || '').replace(/"/g, '""')}","${(l.userName || '').replace(/"/g, '""')}","${(l.action || '').replace(/"/g, '""')}","${(l.entityType || '').replace(/"/g, '""')}","${(l.details || '').replace(/"/g, '""')}","${(l.oldValue || '').replace(/"/g, '""')}","${(l.newValue || '').replace(/"/g, '""')}","${(l.ipAddress || '').replace(/"/g, '""')}","${(l.module || '').replace(/"/g, '""')}"`).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`);
      return res.send(header + rows);
    }
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
