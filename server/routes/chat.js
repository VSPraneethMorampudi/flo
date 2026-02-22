import express from 'express';
import { prisma } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

async function auditChat(req, action, details, entityId = null) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        userId: req.user.id,
        userName: req.user.name,
        details,
        timestamp: new Date().toISOString(),
        entityType: 'Chat',
        entityId,
        department: req.user.department || null
      }
    });
  } catch (_) {}
}

router.get('/channels', async (req, res) => {
  try {
    const channels = await prisma.channel.findMany();
    res.json(channels.map(c => ({ ...c, members: JSON.parse(c.members || '[]') })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/messages', async (req, res) => {
  try {
    const { channelId, recipientId } = req.query;
    let where = {};
    if (channelId) {
      where = { channelId };
    } else if (recipientId) {
      // DM: messages between current user and recipient
      where = {
        OR: [
          { userId: req.user.id, recipientId },
          { userId: recipientId, recipientId: req.user.id }
        ]
      };
    }
    const messages = await prisma.message.findMany({
      where,
      include: { user: { select: { id: true, name: true, avatar: true } } },
      orderBy: { id: 'asc' }
    });
    res.json(messages.map(m => {
      let attachments = [];
      try { attachments = m.attachments ? JSON.parse(m.attachments) : []; } catch (_) {}
      return {
        id: m.id,
        userId: m.userId,
        text: m.text,
        timestamp: m.timestamp,
        isAi: m.isAi,
        channelId: m.channelId,
        recipientId: m.recipientId,
        attachments
      };
    }));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/messages', async (req, res) => {
  try {
    const { text, channelId, recipientId, attachments } = req.body;
    const attachmentsJson = Array.isArray(attachments) ? JSON.stringify(attachments) : '[]';
    const msg = await prisma.message.create({
      data: {
        userId: req.user.id,
        text: text || '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        channelId: channelId || null,
        recipientId: recipientId || null,
        attachments: attachmentsJson
      }
    });
    let atts = [];
    try { atts = JSON.parse(msg.attachments || '[]'); } catch (_) {}

    // Audit: Message Sent (privacy-safe: target only, no content)
    let auditDetails = '';
    if (channelId) {
      const ch = await prisma.channel.findUnique({ where: { id: channelId } });
      auditDetails = `Sent message to #${ch?.name || channelId}`;
    } else if (recipientId) {
      const rec = await prisma.user.findUnique({ where: { id: recipientId }, select: { name: true } });
      auditDetails = `Sent DM to ${rec?.name || recipientId}`;
    }
    if (atts.length > 0) auditDetails += ` (${atts.length} attachment${atts.length > 1 ? 's' : ''})`;
    if (auditDetails) await auditChat(req, 'Message Sent', auditDetails, msg.id);

    res.status(201).json({
      id: msg.id,
      userId: msg.userId,
      text: msg.text,
      timestamp: msg.timestamp,
      isAi: msg.isAi,
      channelId: msg.channelId,
      recipientId: msg.recipientId,
      attachments: atts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/channels', async (req, res) => {
  try {
    const { name, members } = req.body;
    const memberIds = Array.isArray(members) ? members : [req.user.id];
    if (!memberIds.includes(req.user.id)) memberIds.push(req.user.id);
    const channel = await prisma.channel.create({
      data: {
        name: name || 'Channel',
        type: 'group',
        members: JSON.stringify(memberIds)
      }
    });
    const membersList = JSON.parse(channel.members || '[]');

    // Audit: Channel Created
    await auditChat(req, 'Channel Created', `Created #${channel.name} with ${membersList.length} member${membersList.length !== 1 ? 's' : ''}`, channel.id);

    res.status(201).json({ ...channel, members: membersList });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
