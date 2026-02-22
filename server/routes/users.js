import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

const VALID_STATUSES = ['online', 'away', 'busy', 'vacation', 'out_of_office', 'offline'];

router.patch('/me/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use: online, away, busy, vacation, out_of_office, offline' });
    }
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { status }
    });
    const { passwordHash, ...safe } = user;
    res.json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true, name: true, email: true, avatar: true, status: true, role: true, designation: true, department: true, payroll_type: true,
        reportingToId: true,
        reportingTo: { select: { id: true, name: true, designation: true } }
      }
    });
    const mapped = users.map(u => {
      const { reportingTo, ...rest } = u;
      return {
        ...rest,
        reporting_to_user: reportingTo ? { id: reportingTo.id, name: reportingTo.name, designation: reportingTo.designation } : null
      };
    });
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, avatar, status, role, designation, department } = req.body;
    const user = await prisma.user.update({
      where: { id },
      data: { name, email, avatar, status, role, designation, department }
    });
    const { passwordHash, ...safe } = user;
    res.json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, password, avatar, role, designation, department } = req.body;
    const hash = await bcrypt.hash(password || 'password123', 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: hash,
        avatar: avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366F1&color=fff`,
        role: role || 'Employee',
        designation: designation || '',
        department: department || ''
      }
    });
    const { passwordHash, ...safe } = user;
    res.status(201).json(safe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
