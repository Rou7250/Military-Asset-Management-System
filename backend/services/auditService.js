const prisma = require('../config/db');


async function logAction({ userId, action, details }, client = prisma) {
  return client.auditLog.create({
    data: { userId: userId ?? null, action, details },
  });
}

module.exports = { logAction };
