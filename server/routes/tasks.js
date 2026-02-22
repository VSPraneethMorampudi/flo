import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { createAuditLog } from '../utils/audit.js';

const router = express.Router();

router.use(authMiddleware);

function taskToResponse(t) {
  return {
    id: t.id,
    projectId: t.projectId,
    sprintId: t.sprintId,
    phaseId: t.phaseId,
    taskType: t.taskType || 'Task',
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
    department: t.department,
    tags: JSON.parse(t.tags || '[]'),
    timeSpent: t.timeSpent,
    storyPoints: t.storyPoints,
    blockedByIds: JSON.parse(t.blockedByIds || '[]'),
    assignee: t.assignee ? {
      id: t.assignee.id,
      name: t.assignee.name,
      email: t.assignee.email,
      avatar: t.assignee.avatar,
      status: t.assignee.status,
      role: t.assignee.role,
      designation: t.assignee.designation,
      department: t.assignee.department
    } : undefined,
    subtasks: t.subtasks?.map(s => ({ id: s.id, title: s.title, completed: s.completed })) || [],
    comments: t.comments?.map(c => ({
      id: c.id,
      userId: c.userId,
      text: c.text,
      timestamp: c.timestamp
    })) || [],
    attachments: t.attachments?.map(a => ({
      id: a.id,
      type: a.type,
      url: a.url,
      name: a.name,
      size: a.size
    })) || []
  };
}

router.get('/', async (req, res) => {
  try {
    const { projectId } = req.query;
    const where = projectId ? { projectId } : {};
    const tasks = await prisma.task.findMany({
      where,
      include: { assignee: true, subtasks: true, comments: true, attachments: true }
    });
    res.json(tasks.map(taskToResponse));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function auditTask(req, action, details, taskId, oldValue, newValue) {
  try {
    await createAuditLog({
      req,
      action,
      details,
      entityType: 'Task',
      entityId: taskId,
      oldValue: oldValue ?? null,
      newValue: newValue ?? null,
      module: 'Task'
    });
  } catch (_) {}
}

router.post('/', async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, department, tags, assigneeId, projectId, sprintId, phaseId, taskType, storyPoints, blockedByIds, subtasks } = req.body;
    const validTypes = ['Task', 'Story', 'Bug', 'Epic', 'Change Request', 'Incident', 'Support Ticket', 'Phase Gate Approval Item'];
    const task = await prisma.task.create({
      data: {
        title: title || 'Untitled',
        description: description || '',
        taskType: validTypes.includes(taskType) ? taskType : 'Task',
        status: status || 'To Do',
        priority: priority || 'Medium',
        dueDate: dueDate || new Date().toISOString().slice(0, 10),
        department: department || '',
        tags: JSON.stringify(tags || []),
        assigneeId: assigneeId || null,
        projectId: projectId || null,
        sprintId: sprintId || null,
        phaseId: phaseId || null,
        storyPoints: storyPoints ?? null,
        blockedByIds: JSON.stringify(blockedByIds || [])
      },
      include: { assignee: true, subtasks: true, comments: true, attachments: true }
    });
    if (subtasks?.length) {
      for (const st of subtasks) {
        await prisma.subtask.create({
          data: { taskId: task.id, title: st.title, completed: st.completed || false }
        });
      }
    }
    const full = await prisma.task.findUnique({
      where: { id: task.id },
      include: { assignee: true, subtasks: true, comments: true, attachments: true }
    });
    await auditTask(req, 'Task Created', `Created "${task.title}"`, task.id);
    res.status(201).json(taskToResponse(full));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, dueDate, department, tags, assigneeId, projectId, sprintId, phaseId, taskType, timeSpent, storyPoints, blockedByIds } = req.body;
    const validTypes = ['Task', 'Story', 'Bug', 'Epic', 'Change Request', 'Incident', 'Support Ticket', 'Phase Gate Approval Item'];
    const data = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (status !== undefined) data.status = status;
    if (projectId !== undefined) data.projectId = projectId;
    if (sprintId !== undefined) data.sprintId = sprintId || null;
    if (phaseId !== undefined) data.phaseId = phaseId || null;
    if (taskType !== undefined && validTypes.includes(taskType)) data.taskType = taskType;
    if (priority !== undefined) data.priority = priority;
    if (dueDate !== undefined) data.dueDate = dueDate;
    if (department !== undefined) data.department = department;
    if (tags !== undefined) data.tags = JSON.stringify(tags);
    if (assigneeId !== undefined) data.assigneeId = assigneeId || null;
    if (timeSpent !== undefined) data.timeSpent = timeSpent;
    if (storyPoints !== undefined) data.storyPoints = storyPoints ?? null;
    if (blockedByIds !== undefined) data.blockedByIds = JSON.stringify(blockedByIds || []);

    const prev = await prisma.task.findUnique({ where: { id } });
    const task = await prisma.task.update({
      where: { id },
      data,
      include: { assignee: true, subtasks: true, comments: true, attachments: true }
    });
    const changes = [];
    if (data.status && prev?.status !== data.status) changes.push(`status: ${prev?.status} → ${data.status}`);
    if (data.priority && prev?.priority !== data.priority) changes.push(`priority: ${prev?.priority} → ${data.priority}`);
    if (data.assigneeId !== undefined && prev?.assigneeId !== data.assigneeId) changes.push('assignee changed');
    if (changes.length) {
      const statusChange = data.status && prev?.status !== data.status;
      await auditTask(req, 'Task Updated', `"${task.title}": ${changes.join(', ')}`, task.id,
        statusChange ? prev?.status : undefined,
        statusChange ? data.status : undefined
      );
    }
    res.json(taskToResponse(task));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.task.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/comments', async (req, res) => {
  try {
    const { text } = req.body;
    const comment = await prisma.comment.create({
      data: {
        taskId: req.params.id,
        userId: req.user.id,
        text: text || '',
        timestamp: new Date().toLocaleString()
      }
    });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:id/subtasks', async (req, res) => {
  try {
    const { title, completed } = req.body;
    const subtask = await prisma.subtask.create({
      data: { taskId: req.params.id, title: title || '', completed: completed || false }
    });
    res.status(201).json(subtask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id/subtasks/:subId', async (req, res) => {
  try {
    const { completed } = req.body;
    const subtask = await prisma.subtask.update({
      where: { id: req.params.subId },
      data: { completed }
    });
    res.json(subtask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
