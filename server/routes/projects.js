import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        _count: { select: { tasks: true, columns: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    res.json(projects.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      deliveryModel: p.deliveryModel || 'Agile',
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      taskCount: p._count.tasks,
      columnCount: p._count.columns
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, deliveryModel } = req.body;
    const project = await prisma.project.create({
      data: {
        name: name || 'New Project',
        description: description || '',
        deliveryModel: ['Waterfall', 'Agile', 'Hybrid'].includes(deliveryModel) ? deliveryModel : 'Agile'
      }
    });
    // Create default columns for new project
    const defaults = [
      { title: 'To Do', color: 'bg-google-red', text: 'text-google-red' },
      { title: 'In Progress', color: 'bg-google-blue', text: 'text-google-blue' },
      { title: 'Review', color: 'bg-google-yellow', text: 'text-google-yellow' },
      { title: 'Done', color: 'bg-google-green', text: 'text-google-green' }
    ];
    for (const col of defaults) {
      await prisma.kanbanColumn.create({
        data: { ...col, projectId: project.id }
      });
    }
    const full = await prisma.project.findUnique({
      where: { id: project.id },
      include: { columns: true }
    });
    res.status(201).json(full);
  } catch (err) {
    console.error('Project create error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        columns: { orderBy: { id: 'asc' } },
        tasks: { include: { assignee: true, subtasks: true, comments: true, attachments: true } },
        phases: { orderBy: { sequence: 'asc' }, include: { gates: true } }
      }
    });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, description, deliveryModel } = req.body;
    const data = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (deliveryModel !== undefined && ['Waterfall', 'Agile', 'Hybrid'].includes(deliveryModel)) data.deliveryModel = deliveryModel;
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data
    });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
