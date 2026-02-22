import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { projectId } = req.query;
    const where = projectId ? { projectId } : {};
    const sprints = await prisma.sprint.findMany({
      where,
      include: { tasks: true },
      orderBy: { startDate: 'desc' }
    });
    res.json(sprints);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, projectId, startDate, endDate, goal } = req.body;
    const sprint = await prisma.sprint.create({
      data: {
        name: name || `Sprint ${new Date().toISOString().slice(0, 10)}`,
        projectId,
        startDate: startDate || new Date().toISOString().slice(0, 10),
        endDate: endDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        goal: goal || '',
        status: 'planned'
      },
      include: { tasks: true }
    });
    res.status(201).json(sprint);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, startDate, endDate, status, goal } = req.body;
    const data = {};
    if (name !== undefined) data.name = name;
    if (startDate !== undefined) data.startDate = startDate;
    if (endDate !== undefined) data.endDate = endDate;
    if (status !== undefined) data.status = status;
    if (goal !== undefined) data.goal = goal;
    const sprint = await prisma.sprint.update({
      where: { id },
      data,
      include: { tasks: true }
    });
    res.json(sprint);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/start', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.sprint.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: 'Sprint not found' });
    await prisma.sprint.updateMany({
      where: { projectId: existing.projectId },
      data: { status: 'planned' }
    });
    const sprint = await prisma.sprint.update({
      where: { id },
      data: { status: 'active' },
      include: { tasks: true }
    });
    res.json(sprint);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/complete', async (req, res) => {
  try {
    const sprint = await prisma.sprint.update({
      where: { id: req.params.id },
      data: { status: 'completed' },
      include: { tasks: true }
    });
    res.json(sprint);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.task.updateMany({ where: { sprintId: req.params.id }, data: { sprintId: null } });
    await prisma.sprint.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
