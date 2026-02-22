import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();
router.use(authMiddleware);

const WATERFALL_PHASES = [
  'Initiation',
  'Requirement (SRS)',
  'Design (HLD/LLD)',
  'Development',
  'Testing/UAT',
  'Deployment',
  'Maintenance'
];

// List phases for a project
router.get('/project/:projectId', async (req, res) => {
  try {
    const phases = await prisma.phase.findMany({
      where: { projectId: req.params.projectId },
      orderBy: { sequence: 'asc' },
      include: { gates: true }
    });
    res.json(phases);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create phases for a Waterfall/Hybrid project
router.post('/project/:projectId/init', async (req, res) => {
  try {
    const project = await prisma.project.findUnique({ where: { id: req.params.projectId } });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    if (!['Waterfall', 'Hybrid'].includes(project.deliveryModel)) {
      return res.status(400).json({ error: 'Phases only apply to Waterfall or Hybrid projects' });
    }
    const existing = await prisma.phase.count({ where: { projectId: req.params.projectId } });
    if (existing > 0) return res.status(400).json({ error: 'Phases already exist' });

    const phases = await prisma.$transaction(
      WATERFALL_PHASES.map((name, i) =>
        prisma.phase.create({
          data: { name, sequence: i + 1, projectId: req.params.projectId }
        })
      )
    );
    await createAuditLog({
      req,
      action: 'Phases Initialized',
      details: `Created ${phases.length} phases for project ${project.name}`,
      entityType: 'Project',
      entityId: req.params.projectId,
      module: 'Phase'
    });
    res.status(201).json(phases);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update phase dates
router.put('/:id', async (req, res) => {
  try {
    const { startDate, endDate } = req.body;
    const phase = await prisma.phase.update({
      where: { id: req.params.id },
      data: { startDate: startDate ?? undefined, endDate: endDate ?? undefined }
    });
    res.json(phase);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Submit phase gate for approval (PM)
router.post('/:phaseId/gate/submit', async (req, res) => {
  try {
    const phase = await prisma.phase.findUnique({
      where: { id: req.params.phaseId },
      include: { project: true }
    });
    if (!phase) return res.status(404).json({ error: 'Phase not found' });
    const existing = await prisma.phaseGate.findFirst({ where: { phaseId: phase.id } });
    if (existing && existing.status !== 'Rejected') {
      return res.status(400).json({ error: 'Gate already submitted or approved' });
    }
    let gate;
    if (existing) {
      gate = await prisma.phaseGate.update({
        where: { id: existing.id },
        data: {
          status: 'Pending',
          submittedById: req.user.id,
          submittedAt: new Date(),
          reviewedById: null,
          reviewedAt: null,
          reviewComment: null
        }
      });
    } else {
      gate = await prisma.phaseGate.create({
        data: {
          phaseId: phase.id,
          status: 'Pending',
          submittedById: req.user.id,
          submittedAt: new Date()
        }
      });
    }
    await createAuditLog({
      req,
      action: 'Phase Gate Submitted',
      details: `Phase "${phase.name}" gate submitted for approval`,
      entityType: 'PhaseGate',
      entityId: gate.id,
      module: 'PhaseGate'
    });
    res.status(201).json(gate);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Approve/Reject phase gate (Dept Head / Leadership)
router.put('/gate/:gateId', async (req, res) => {
  try {
    const { status, reviewComment } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Approved or Rejected' });
    }
    const isLeadership = ['Super Admin', 'Admin'].includes(req.user.role || '');
    const isDeptHead = ['Manager', 'Project Manager'].includes(req.user.role || '');
    if (!isLeadership && !isDeptHead) {
      return res.status(403).json({ error: 'Only Dept Head or Leadership can approve phase gates' });
    }
    const gate = await prisma.phaseGate.findUnique({
      where: { id: req.params.gateId },
      include: { phase: { include: { project: true } } }
    });
    if (!gate) return res.status(404).json({ error: 'Gate not found' });
    if (gate.status !== 'Pending') {
      return res.status(400).json({ error: 'Gate already processed' });
    }
    const updated = await prisma.phaseGate.update({
      where: { id: gate.id },
      data: {
        status,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
        reviewComment: reviewComment || null
      },
      include: { phase: true }
    });
    await createAuditLog({
      req,
      action: `Phase Gate ${status}`,
      details: `Phase "${gate.phase.name}" gate ${status}${reviewComment ? ` | ${reviewComment}` : ''}`,
      entityType: 'PhaseGate',
      entityId: gate.id,
      oldValue: 'Pending',
      newValue: status,
      module: 'PhaseGate'
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
