import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const scope = req.query.scope; // 'self' | 'team' | 'org'
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    const isManager = ['Manager', 'Project Manager', 'Team Lead'].includes(req.user.role || '');

    let userIds = [req.user.id];
    const effectiveScope = scope || (isLeadership ? 'org' : isManager ? 'team' : 'self');

    if (effectiveScope === 'team' && isManager) {
      const reports = await prisma.user.findMany({
        where: { reportingToId: req.user.id },
        select: { id: true }
      });
      userIds = [req.user.id, ...reports.map(r => r.id)];
    } else if (effectiveScope === 'org' && isLeadership) {
      const allUsers = await prisma.user.findMany({ select: { id: true } });
      userIds = allUsers.map(u => u.id);
    }

    const records = await prisma.attendanceRecord.findMany({
      where: { userId: { in: userIds } },
      orderBy: { date: 'desc' },
      include: { user: { select: { id: true, name: true, avatar: true, department: true } } }
    });
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/check-in', async (req, res) => {
  try {
    const now = new Date();
    const dateStr = now.toLocaleDateString();
    const checkInStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const record = await prisma.attendanceRecord.create({
      data: {
        userId: req.user.id,
        date: dateStr,
        checkIn: checkInStr,
        duration: 'Active'
      }
    });
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/check-out', async (req, res) => {
  try {
    const records = await prisma.attendanceRecord.findMany({
      where: { userId: req.user.id, checkOut: null },
      orderBy: { date: 'desc' },
      take: 1
    });
    if (!records.length) return res.status(400).json({ error: 'No active check-in found' });
    const now = new Date();
    const checkOutStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const start = new Date(records[0].date + ' ' + records[0].checkIn);
    const durationMs = now - start;
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    const durationStr = `${hours}h ${minutes}m`;
    const record = await prisma.attendanceRecord.update({
      where: { id: records[0].id },
      data: { checkOut: checkOutStr, duration: durationStr }
    });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
