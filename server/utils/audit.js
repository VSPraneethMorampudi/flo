import { prisma } from '../db.js';

/**
 * Create audit log with full govt-compliant fields.
 * @param {Object} opts
 * @param {Object} opts.req - Express request (for user, IP)
 * @param {string} opts.action - Action name
 * @param {string} opts.details - Human-readable details
 * @param {string} opts.entityType - Task, Leave, Project, PhaseGate, Incident, etc.
 * @param {string} [opts.entityId] - ID of affected entity
 * @param {string} [opts.oldValue] - Previous value (JSON or text)
 * @param {string} [opts.newValue] - New value after change
 * @param {string} [opts.module] - Module name
 */
export async function createAuditLog(opts) {
  const { req, action, details, entityType, entityId, oldValue, newValue, module } = opts;
  const ip = req?.ip || req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req?.connection?.remoteAddress || null;
  const userId = req?.user?.id ?? 'system';
  const userName = req?.user?.name ?? 'System';
  const department = req?.user?.department ?? null;

  try {
    await prisma.auditLog.create({
      data: {
        action,
        userId,
        userName,
        details: details || '',
        timestamp: new Date().toISOString(),
        entityType: entityType || 'System',
        entityId: entityId || null,
        department,
        oldValue: oldValue ?? null,
        newValue: newValue ?? null,
        ipAddress: ip || null,
        module: module || entityType || null
      }
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}
