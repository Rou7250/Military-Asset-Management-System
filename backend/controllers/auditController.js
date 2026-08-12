const prisma = require('../config/db');

async function listAuditLogs(req, res) {
  try {
    const { userId, action, startDate, endDate } = req.query;
    const where = {};
    if (userId) where.userId = Number(userId);
    if (action) where.action = action;
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const logs = await prisma.auditLog.findMany({
      where,
      include: { user: { select: { username: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    res.status(200).json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch audit logs.' });
  }
}

module.exports = { listAuditLogs };
