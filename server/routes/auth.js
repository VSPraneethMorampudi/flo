import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'flowqet-jwt-secret-change-in-production';

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    if (!user.passwordHash) return res.status(401).json({ error: 'Invalid email or password' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { status: 'online' }
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    const { passwordHash, ...safeUser } = updated;
    res.json({ user: safeUser, token });
  } catch (err) {
    console.error('[Auth] Login error:', err);
    const message = err.message || 'Internal server error';
    // In development, return the real error to help debug (e.g. DB connection, Prisma)
    const isDev = process.env.NODE_ENV !== 'production';
    res.status(500).json({ error: isDev ? message : 'Internal server error' });
  }
});

router.post('/logout', async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      await prisma.user.update({
        where: { id: decoded.userId },
        data: { status: 'offline' }
      });
    } catch (_) {}
  }
  res.json({ ok: true });
});

router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true, name: true, email: true, avatar: true, status: true, role: true, designation: true, department: true, payroll_type: true, reportingToId: true, governanceLevel: true,
        reportingTo: { select: { id: true, name: true, designation: true } }
      }
    });
    if (!user) return res.status(401).json({ error: 'User not found' });
    const { reportingTo, ...rest } = user;
    res.json({
      ...rest,
      reporting_to_user: reportingTo ? { id: reportingTo.id, name: reportingTo.name, designation: reportingTo.designation } : null
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
