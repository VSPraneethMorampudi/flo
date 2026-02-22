import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();
router.use(authMiddleware);

/** Unified approval inbox: phase gates, budget escalations, vendor deliverables */
router.get('/inbox', async (req, res) => {
  try {
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    const isDeptHead = ['Manager', 'Project Manager'].includes(req.user.role || '');

    const [phaseGates, budgetEscalations, vendorDeliverables] = await Promise.all([
      prisma.phaseGate.findMany({
        where: { status: 'Pending' },
        include: { phase: { include: { project: true } } }
      }),
      prisma.budgetEscalation.findMany({
        where: { status: 'Pending' }
      }),
      prisma.vendorDeliverable.findMany({
        where: { status: 'Submitted' }
      })
    ]);

    res.json({
      phaseGates: phaseGates.map(g => ({
        id: g.id,
        type: 'phaseGate',
        phaseName: g.phase?.name,
        projectName: g.phase?.project?.name,
        submittedAt: g.submittedAt,
        status: g.status
      })),
      budgetEscalations: budgetEscalations.map(b => ({
        id: b.id,
        type: 'budgetEscalation',
        amount: b.amount,
        reason: b.reason,
        submittedAt: b.submittedAt,
        status: b.status
      })),
      vendorDeliverables: vendorDeliverables.map(v => ({
        id: v.id,
        type: 'vendorDeliverable',
        title: v.title,
        dueDate: v.dueDate,
        submittedAt: v.submittedAt,
        status: v.status
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Budget Escalation ---
router.post('/budget-escalation', async (req, res) => {
  try {
    const isDeptHead = ['Manager', 'Project Manager', 'Super Admin', 'Admin'].includes(req.user.role || '');
    if (!isDeptHead) return res.status(403).json({ error: 'Only Dept Head can submit budget escalation' });
    const { projectId, amount, reason } = req.body;
    const esc = await prisma.budgetEscalation.create({
      data: {
        projectId: projectId || null,
        amount: amount || '',
        reason: reason || ''
      }
    });
    await createAuditLog({
      req,
      action: 'Budget Escalation Submitted',
      details: `Amount: ${amount} | Reason: ${reason}`,
      entityType: 'BudgetEscalation',
      entityId: esc.id,
      module: 'Approval'
    });
    res.status(201).json(esc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/budget-escalation/:id', async (req, res) => {
  try {
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    if (!isLeadership) return res.status(403).json({ error: 'Only CEO/Leadership can approve budget escalation' });
    const { status, reviewComment } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Approved or Rejected' });
    }
    const esc = await prisma.budgetEscalation.findUnique({ where: { id: req.params.id } });
    if (!esc) return res.status(404).json({ error: 'Not found' });
    if (esc.status !== 'Pending') return res.status(400).json({ error: 'Already processed' });
    const updated = await prisma.budgetEscalation.update({
      where: { id: req.params.id },
      data: {
        status,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
        reviewComment: reviewComment || null
      }
    });
    await createAuditLog({
      req,
      action: `Budget Escalation ${status}`,
      details: `Amount: ${esc.amount} | ${reviewComment || ''}`,
      entityType: 'BudgetEscalation',
      entityId: esc.id,
      oldValue: 'Pending',
      newValue: status,
      module: 'Approval'
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Vendor Deliverable ---
router.post('/vendor-deliverable', async (req, res) => {
  try {
    const { title, description, projectId, dueDate } = req.body;
    const deliv = await prisma.vendorDeliverable.create({
      data: {
        title: title || 'Untitled',
        description: description || '',
        projectId: projectId || null,
        dueDate: dueDate || new Date().toISOString().slice(0, 10)
      }
    });
    await createAuditLog({
      req,
      action: 'Vendor Deliverable Created',
      details: `Created "${title}"`,
      entityType: 'VendorDeliverable',
      entityId: deliv.id,
      module: 'Approval'
    });
    res.status(201).json(deliv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/vendor-deliverable/:id/submit', async (req, res) => {
  try {
    const deliv = await prisma.vendorDeliverable.findUnique({ where: { id: req.params.id } });
    if (!deliv) return res.status(404).json({ error: 'Not found' });
    if (deliv.status !== 'Pending') return res.status(400).json({ error: 'Already submitted' });
    const updated = await prisma.vendorDeliverable.update({
      where: { id: req.params.id },
      data: { status: 'Submitted', submittedAt: new Date() }
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/vendor-deliverable/:id', async (req, res) => {
  try {
    const isDeptHead = ['Manager', 'Project Manager', 'Super Admin', 'Admin'].includes(req.user.role || '');
    if (!isDeptHead) return res.status(403).json({ error: 'Only PM/Dept Head can approve vendor deliverables' });
    const { status, reviewComment } = req.body;
    if (!['Accepted', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Accepted or Rejected' });
    }
    const deliv = await prisma.vendorDeliverable.findUnique({ where: { id: req.params.id } });
    if (!deliv) return res.status(404).json({ error: 'Not found' });
    if (deliv.status !== 'Submitted') return res.status(400).json({ error: 'Not yet submitted for review' });
    const updated = await prisma.vendorDeliverable.update({
      where: { id: req.params.id },
      data: {
        status,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
        reviewComment: reviewComment || null
      }
    });
    await createAuditLog({
      req,
      action: `Vendor Deliverable ${status}`,
      details: `"${deliv.title}" ${status}`,
      entityType: 'VendorDeliverable',
      entityId: deliv.id,
      oldValue: 'Submitted',
      newValue: status,
      module: 'Approval'
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
