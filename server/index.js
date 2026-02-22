import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import taskRoutes from './routes/tasks.js';
import tagRoutes from './routes/tags.js';
import attendanceRoutes from './routes/attendance.js';
import leaveRoutes from './routes/leaves.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notifications.js';
import auditRoutes from './routes/audit.js';
import kanbanRoutes from './routes/kanban.js';
import projectRoutes from './routes/projects.js';
import sprintRoutes from './routes/sprints.js';
import uploadRoutes from './routes/upload.js';
import phaseRoutes from './routes/phases.js';
import approvalRoutes from './routes/approvals.js';
import incidentRoutes from './routes/incidents.js';
import changeRequestRoutes from './routes/changeRequests.js';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Serve uploaded files (under /api so proxy works in dev)
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/kanban', kanbanRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/sprints', sprintRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/phases', phaseRoutes);
app.use('/api/approvals', approvalRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/change-requests', changeRequestRoutes);

// Serve static frontend in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Flowqet server running on http://localhost:${PORT}`);
});
