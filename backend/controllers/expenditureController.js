const prisma = require('../config/db');
const { logAction } = require('../services/auditService');
const { currentAvailable } = require('../services/inventoryService');

async function createExpenditure(req, res) {
  try {
    const { baseId, equipmentTypeId, quantity, reason, date } = req.body;
    if (!baseId || !equipmentTypeId || !quantity) {
      return res.status(400).json({ message: 'baseId, equipmentTypeId and quantity are required.' });
    }
    if (Number(quantity) <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero.' });
    }

    const [base, equipmentType] = await Promise.all([
      prisma.base.findUnique({ where: { id: Number(baseId) } }),
      prisma.equipmentType.findUnique({ where: { id: Number(equipmentTypeId) } }),
    ]);
    if (!base) return res.status(404).json({ message: 'Base not found.' });
    if (!equipmentType) return res.status(404).json({ message: 'Equipment type not found.' });

    const available = await currentAvailable(Number(baseId), Number(equipmentTypeId));
    if (available < Number(quantity)) {
      return res.status(409).json({ message: `Insufficient inventory. Available: ${available}, requested: ${quantity}.` });
    }

    const result = await prisma.$transaction(async (tx) => {
      const expenditure = await tx.expenditure.create({
        data: {
          baseId: Number(baseId),
          equipmentTypeId: Number(equipmentTypeId),
          quantity: Number(quantity),
          reason: reason || null,
          expendedById: req.user.userId,
          expendedAt: date ? new Date(date) : undefined,
        },
      });
      await logAction(
        {
          userId: req.user.userId,
          action: 'EXPENDITURE',
          details: `Expended ${quantity} x ${equipmentType.name} at ${base.name}${reason ? ` (${reason})` : ''}`,
        },
        tx
      );
      return expenditure;
    });

    res.status(201).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create expenditure.' });
  }
}

async function listExpenditures(req, res) {
  try {
    const { baseId, equipmentTypeId } = req.query;
    const scopedBaseId = req.user.role === 'BASE_COMMANDER' ? req.user.baseId : baseId;
    const where = {};
    if (scopedBaseId) where.baseId = Number(scopedBaseId);
    if (equipmentTypeId) where.equipmentTypeId = Number(equipmentTypeId);

    const expenditures = await prisma.expenditure.findMany({
      where,
      include: { base: true, equipmentType: true, expendedBy: { select: { username: true } } },
      orderBy: { expendedAt: 'desc' },
    });
    res.status(200).json(expenditures);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch expenditures.' });
  }
}

async function getExpenditure(req, res) {
  try {
    const expenditure = await prisma.expenditure.findUnique({
      where: { id: Number(req.params.id) },
      include: { base: true, equipmentType: true, expendedBy: { select: { username: true } } },
    });
    if (!expenditure) return res.status(404).json({ message: 'Expenditure not found.' });
    if (req.user.role === 'BASE_COMMANDER' && expenditure.baseId !== req.user.baseId) {
      return res.status(403).json({ message: 'Access Denied: Insufficient authorization level.' });
    }
    res.status(200).json(expenditure);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch expenditure.' });
  }
}

module.exports = { createExpenditure, listExpenditures, getExpenditure };
