import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const scope = req.query.scope; // 'self' | 'team' | 'org' - if omitted, auto-detect by role
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    const isManager = ['Manager', 'Project Manager', 'Team Lead'].includes(req.user.role || '');

    let where = { userId: req.user.id };
    const effectiveScope = scope || (isLeadership ? 'org' : isManager ? 'team' : 'self');

    if (effectiveScope === 'team' && isManager) {
      const reports = await prisma.user.findMany({
        where: { reportingToId: req.user.id },
        select: { id: true }
      });
      const reportIds = reports.map(r => r.id);
      where = reportIds.length ? { userId: { in: [req.user.id, ...reportIds] } } : where;
    } else if (effectiveScope === 'org' && isLeadership) {
      where = {};
    }

    const leaves = await prisma.leaveRequest.findMany({
      where,
      orderBy: { startDate: 'desc' },
      include: { user: { select: { id: true, name: true, email: true, avatar: true, department: true } } }
    });
    res.json(leaves);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { startDate, endDate, type, reason, duration } = req.body;
    const leave = await prisma.leaveRequest.create({
      data: {
        userId: req.user.id,
        startDate: startDate || '',
        endDate: endDate || '',
        type: type || 'Casual',
        reason: reason || '',
        duration: ['full', 'half', '2h'].includes(duration) ? duration : 'full'
      }
    });
    res.status(201).json(leave);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Approve or reject leave (Manager/Leadership only)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewComment } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Approved or Rejected' });
    }
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    const isManager = ['Manager', 'Project Manager', 'Team Lead'].includes(req.user.role || '');
    if (!isLeadership && !isManager) {
      return res.status(403).json({ error: 'Only managers can approve/reject leaves' });
    }
    const leave = await prisma.leaveRequest.findUnique({ where: { id }, include: { user: true } });
    if (!leave) return res.status(404).json({ error: 'Leave not found' });
    if (leave.status !== 'Pending') {
      return res.status(400).json({ error: 'Leave already processed' });
    }
    // Manager can only approve team (direct reports); Leadership can approve anyone
    if (!isLeadership) {
      const reports = await prisma.user.findMany({
        where: { reportingToId: req.user.id },
        select: { id: true }
      });
      const reportIds = reports.map(r => r.id);
      if (!reportIds.includes(leave.userId) && leave.userId !== req.user.id) {
        return res.status(403).json({ error: 'You can only approve leaves for your direct reports' });
      }
    }
    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        reviewComment: reviewComment || null,
        reviewedById: req.user.id,
        reviewedAt: new Date()
      },
      include: { user: { select: { id: true, name: true, email: true, avatar: true, department: true } } }
    });
    await createAuditLog({
      req,
      action: `Leave ${status}`,
      details: `Leave ${status}: ${leave.user.name} (${leave.startDate}–${leave.endDate})${reviewComment ? ` | Comment: ${reviewComment}` : ''}`,
      entityType: 'Leave',
      entityId: id,
      oldValue: 'Pending',
      newValue: status,
      module: 'Leave'
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk approve/reject
router.post('/bulk-action', async (req, res) => {
  try {
    const { ids, status, reviewComment } = req.body;
    if (!Array.isArray(ids) || ids.length === 0 || !['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'ids array and status (Approved|Rejected) required' });
    }
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    const isManager = ['Manager', 'Project Manager', 'Team Lead'].includes(req.user.role || '');
    if (!isLeadership && !isManager) {
      return res.status(403).json({ error: 'Only managers can bulk approve/reject' });
    }
    let reportIds = [];
    if (!isLeadership) {
      const reports = await prisma.user.findMany({
        where: { reportingToId: req.user.id },
        select: { id: true }
      });
      reportIds = reports.map(r => r.id);
    }
    const pending = await prisma.leaveRequest.findMany({
      where: {
        id: { in: ids },
        status: 'Pending'
      },
      include: { user: true }
    });
    const allowed = isLeadership
      ? pending
      : pending.filter(l => reportIds.includes(l.userId));
    const allowedIds = allowed.map(l => l.id);
    await prisma.leaveRequest.updateMany({
      where: { id: { in: allowedIds } },
      data: {
        status,
        reviewComment: reviewComment || null,
        reviewedById: req.user.id,
        reviewedAt: new Date()
      }
    });
    const updated = await prisma.leaveRequest.findMany({
      where: { id: { in: allowedIds } },
      include: { user: { select: { id: true, name: true, email: true, avatar: true, department: true } } }
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
