import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/columns/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    const columns = await prisma.kanbanColumn.findMany({
      where: { projectId: projectId || null },
      orderBy: { id: 'asc' }
    });
    res.json(columns);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/columns', async (req, res) => {
  try {
    const { title, color, text, projectId } = req.body;
    const t = title || 'Column';
    const col = await prisma.kanbanColumn.create({
      data: {
        title: t,
        color: color || 'bg-gray-400',
        text: text || 'text-gray-700',
        projectId: projectId || null
      }
    });
    res.status(201).json(col);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/columns/:id', async (req, res) => {
  try {
    const { title, color, text } = req.body;
    const data = {};
    if (title !== undefined) data.title = title;
    if (color !== undefined) data.color = color;
    if (text !== undefined) data.text = text;
    if (Object.keys(data).length === 0) return res.status(400).json({ error: 'No fields to update' });
    const col = await prisma.kanbanColumn.update({
      where: { id: req.params.id },
      data
    });
    res.json(col);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/columns/:id', async (req, res) => {
  try {
    const col = await prisma.kanbanColumn.findUnique({ where: { id: req.params.id } });
    if (!col) return res.status(404).json({ error: 'Column not found' });
    const projectColumns = await prisma.kanbanColumn.findMany({
      where: { projectId: col.projectId }
    });
    if (projectColumns.length <= 1) return res.status(400).json({ error: 'Cannot delete the last column' });
    const otherColumn = projectColumns.find(c => c.id !== col.id);
    if (otherColumn && col.projectId) {
      await prisma.task.updateMany({
        where: { projectId: col.projectId, status: col.id },
        data: { status: otherColumn.id }
      });
    }
    await prisma.kanbanColumn.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
