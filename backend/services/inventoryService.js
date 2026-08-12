const prisma = require('../config/db');


function scopeFilter({ baseId, equipmentTypeId }) {
  const filters = [];
  if (baseId) filters.push({ baseId: Number(baseId) });
  if (equipmentTypeId) filters.push({ equipmentTypeId: Number(equipmentTypeId) });
  return filters;
}


async function sumQuantity(model, { baseId, equipmentTypeId, before, after }, dateField = 'createdAt') {
  const where = { AND: scopeFilter({ baseId, equipmentTypeId }) };
  if (before || after) {
    where[dateField] = {};
    if (after) where[dateField].gte = after;
    if (before) where[dateField].lt = before;
  }
  const result = await prisma[model].aggregate({ where, _sum: { quantity: true } });
  return result._sum.quantity || 0;
}


async function sumTransfers(direction, { baseId, equipmentTypeId, before, after }) {
  const baseField = direction === 'IN' ? 'destinationBaseId' : 'sourceBaseId';
  const where = {};
  if (baseId) where[baseField] = Number(baseId);
  if (equipmentTypeId) where.equipmentTypeId = Number(equipmentTypeId);
  if (before || after) {
    where.createdAt = {};
    if (after) where.createdAt.gte = after;
    if (before) where.createdAt.lt = before;
  }
  const result = await prisma.transfer.aggregate({ where, _sum: { quantity: true } });
  return result._sum.quantity || 0;
}


async function computeBalances({ baseId, equipmentTypeId, startDate, endDate }) {
  const after = startDate ? new Date(startDate) : undefined;

  const before = endDate ? new Date(new Date(endDate).getTime() + 24 * 60 * 60 * 1000) : undefined;
  const scope = { baseId, equipmentTypeId };


  const [openPurchases, openTransfersIn, openTransfersOut, openAssigned, openExpended] = await Promise.all([
    after ? sumQuantity('purchase', { ...scope, before: after }) : 0,
    after ? sumTransfers('IN', { ...scope, before: after }) : 0,
    after ? sumTransfers('OUT', { ...scope, before: after }) : 0,
    after ? sumQuantity('assignment', { ...scope, before: after }, 'assignedAt') : 0,
    after ? sumQuantity('expenditure', { ...scope, before: after }, 'expendedAt') : 0,
  ]);
  const openingBalance = openPurchases + openTransfersIn - openTransfersOut - openAssigned - openExpended;


  const periodWindow = { ...scope, after, before };
  const [purchases, transfersIn, transfersOut, assigned, expended] = await Promise.all([
    sumQuantity('purchase', periodWindow),
    sumTransfers('IN', periodWindow),
    sumTransfers('OUT', periodWindow),
    sumQuantity('assignment', periodWindow, 'assignedAt'),
    sumQuantity('expenditure', periodWindow, 'expendedAt'),
  ]);

  const netMovement = purchases + transfersIn - transfersOut;
  const closingBalance = openingBalance + netMovement - assigned - expended;

  return {
    openingBalance,
    purchases,
    transfersIn,
    transfersOut,
    netMovement,
    assigned,
    expended,
    closingBalance,
  };
}


async function currentAvailable(baseId, equipmentTypeId) {
  const { closingBalance } = await computeBalances({ baseId, equipmentTypeId });
  return closingBalance;
}

module.exports = { computeBalances, currentAvailable };
